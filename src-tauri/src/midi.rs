//! WinMM short input messages only. Driver callbacks must not invoke WebView2,
//! close devices, wait on the UI thread, or dereference per-device userdata.
use crossbeam_channel::{bounded, Sender};
use std::{
    io,
    mem::size_of,
    ptr,
    sync::{
        atomic::{AtomicBool, AtomicUsize, Ordering},
        OnceLock,
    },
    thread,
};
use tauri::{AppHandle, Emitter};
use windows_sys::Win32::Media::{
    Audio::{
        midiInClose, midiInGetDevCapsW, midiInGetNumDevs, midiInOpen, midiInReset, midiInStart,
        midiInStop, CALLBACK_FUNCTION, HMIDIIN, MIDIINCAPSW,
    },
    MMSYSERR_NOERROR, MM_MIM_DATA, MM_MIM_ERROR,
};

type Packet = (usize, [u8; 3]);
static QUEUE: OnceLock<Sender<Packet>> = OnceLock::new();
static GENERATION: AtomicUsize = AtomicUsize::new(0);
static DROPPED: AtomicBool = AtomicBool::new(false);

pub fn ports() -> Vec<String> {
    // Keep entries for failed capability queries. Filtering them would
    // shift every subsequent index away from the WinMM device number.
    (0..unsafe { midiInGetNumDevs() } as usize)
        .map(|index| {
            let mut caps = MIDIINCAPSW::default();
            let code =
                unsafe { midiInGetDevCapsW(index, &mut caps, size_of::<MIDIINCAPSW>() as u32) };
            let name = caps.szPname;
            let len = name.iter().position(|c| *c == 0).unwrap_or(name.len());
            if code == MMSYSERR_NOERROR && len > 0 {
                String::from_utf16_lossy(&name[..len])
            } else {
                format!("MIDI input {}", index + 1)
            }
        })
        .collect()
}

fn unpack(word: usize) -> Option<[u8; 3]> {
    let status = word as u8;
    // Ignore clock, active sensing, SysEx and other system messages.
    if !(0x80..=0xef).contains(&status) {
        return None;
    }
    let data1 = (word >> 8) as u8;
    let data2 = match status & 0xf0 {
        0xc0 | 0xd0 => 0,
        _ => (word >> 16) as u8,
    };
    (data1 < 128 && data2 < 128).then_some([status, data1, data2])
}

unsafe extern "system" fn receive(
    _: HMIDIIN,
    message: u32,
    generation: usize,
    word: usize,
    _: usize,
) {
    if generation != GENERATION.load(Ordering::Acquire) {
        return;
    }
    if message == MM_MIM_ERROR {
        DROPPED.store(true, Ordering::Release);
    }
    if message == MM_MIM_DATA {
        if let (Some(queue), Some(bytes)) = (QUEUE.get(), unpack(word)) {
            if queue.try_send((generation, bytes)).is_err() {
                DROPPED.store(true, Ordering::Release);
            }
        }
    }
}

#[derive(Default)]
pub struct Input {
    // Opaque WinMM handle, never dereferenced. Only the command mutex
    // owner can control it. The callback receives a generation number.
    handle: Option<usize>,
}

impl Input {
    pub fn new(app: AppHandle) -> io::Result<Self> {
        let (sender, receiver) = bounded::<Packet>(1024);
        QUEUE
            .set(sender)
            .map_err(|_| io::Error::other("MIDI already initialized"))?;
        thread::Builder::new()
            .name("midi-input".into())
            .spawn(move || {
                while let Ok((generation, bytes)) = receiver.recv() {
                    if generation != GENERATION.load(Ordering::Acquire) {
                        continue;
                    }
                    if DROPPED.swap(false, Ordering::AcqRel) {
                        // A missing note-off can leave a sustained voice.
                        while receiver.try_recv().is_ok() {}
                        let _ = app.emit("midi-reset", ());
                        continue;
                    }
                    let _ = app.emit("midi", bytes);
                }
            })?;
        Ok(Self::default())
    }

    fn disconnect(&mut self) -> Result<(), String> {
        GENERATION.fetch_add(1, Ordering::AcqRel);
        if let Some(raw) = self.handle {
            let handle = raw as HMIDIIN;
            // SAFETY: handle came from a successful midiInOpen. No SysEx
            // buffers are submitted, so there are no buffer lifetimes to end.
            let code = unsafe {
                midiInStop(handle);
                midiInReset(handle);
                midiInClose(handle)
            };
            if code != MMSYSERR_NOERROR {
                return Err(format!("Could not close the MIDI input (WinMM {code})."));
            }
            self.handle = None;
        }
        Ok(())
    }

    pub fn connect(&mut self, index: i32) -> Result<(), String> {
        if index == -1 {
            return self.disconnect();
        }
        if index < 0 || index as u32 >= unsafe { midiInGetNumDevs() } {
            return Err("MIDI input unavailable. Refresh the device list.".into());
        }
        self.disconnect()?;
        let generation = GENERATION.load(Ordering::Acquire);
        DROPPED.store(false, Ordering::Release);
        let mut handle = ptr::null_mut();
        // SAFETY: receive has the MIDIINPROC ABI and static lifetime. The
        // generation is a value, never a pointer into temporary storage.
        let code = unsafe {
            midiInOpen(
                &mut handle,
                index as u32,
                receive as *const () as usize,
                generation,
                CALLBACK_FUNCTION,
            )
        };
        if code != MMSYSERR_NOERROR {
            return Err(format!("Could not open the MIDI input (WinMM {code})."));
        }
        self.handle = Some(handle as usize);
        let code = unsafe { midiInStart(handle) };
        if code != MMSYSERR_NOERROR {
            let _ = self.disconnect();
            return Err(format!("Could not start the MIDI input (WinMM {code})."));
        }
        Ok(())
    }
}

impl Drop for Input {
    fn drop(&mut self) {
        let _ = self.disconnect();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn short_input_preserves_channel_velocity_and_sustain() {
        assert_eq!(unpack(0x7f3c91), Some([0x91, 60, 127]));
        assert_eq!(unpack(0x003c91), Some([0x91, 60, 0]));
        assert_eq!(unpack(0x143c81), Some([0x81, 60, 20]));
        assert_eq!(unpack(0x7f40bf), Some([0xbf, 64, 127]));
        assert_eq!(unpack(0xfe149c), None);
        assert_eq!(unpack(0xffffff), None);
        assert_eq!(unpack(0xf8), None);
        assert_eq!(unpack(0xfe1fc2), Some([0xc2, 31, 0]));
    }

    #[test]
    fn enumerates_without_opening_and_disconnects_when_idle() {
        let _ = ports();
        let mut input = Input::default();
        assert!(input.connect(-2).is_err());
        assert!(input.connect(i32::MAX).is_err());
        input.connect(-1).unwrap();
        input.connect(-1).unwrap();
    }
}
