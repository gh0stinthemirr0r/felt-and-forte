//! WinMM short input messages only. Driver callbacks must not invoke WebView2,
//! close devices, wait on the UI thread, or dereference per-device userdata.
use crossbeam_channel::{bounded, select_biased, RecvTimeoutError, Sender};
use serde::Serialize;
use std::{
    io,
    mem::size_of,
    ptr,
    sync::{
        atomic::{AtomicBool, AtomicUsize, Ordering},
        Mutex, OnceLock,
    },
    thread,
    time::Duration,
};
use tauri::{AppHandle, Emitter, Manager};
use windows_sys::Win32::Media::{
    Audio::{
        midiInClose, midiInGetDevCapsW, midiInGetID, midiInGetNumDevs, midiInOpen, midiInReset,
        midiInStart, midiInStop, CALLBACK_FUNCTION, HMIDIIN, MIDIINCAPSW,
    },
    MMSYSERR_INVALHANDLE, MMSYSERR_NODRIVER, MMSYSERR_NOERROR, MM_MIM_CLOSE, MM_MIM_DATA,
    MM_MIM_ERROR,
};

type Packet = (usize, [u8; 3]);
static QUEUE: OnceLock<Sender<Packet>> = OnceLock::new();
static GENERATION: AtomicUsize = AtomicUsize::new(0);
static CLOSED: AtomicUsize = AtomicUsize::new(usize::MAX);
static DROPPED: AtomicBool = AtomicBool::new(false);
const POLL: Duration = Duration::from_millis(800);
const CHANGED: &str = "MIDI inputs changed. Choose the keyboard again.";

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
    if message == MM_MIM_CLOSE {
        // A driver can drop an open handle even if the replacement
        // keyboard has an identical name by the time we next enumerate.
        CLOSED.store(generation, Ordering::Release);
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

#[derive(Clone, Serialize)]
struct PortChange {
    disconnected: bool,
    name: Option<String>,
}

fn change(before: &[String], after: &[String], lost: Option<String>) -> Option<PortChange> {
    (before != after || lost.is_some()).then_some(PortChange {
        disconnected: lost.is_some(),
        name: lost,
    })
}

// Keep WinMM enumeration off both the UI thread and the low-latency
// packet path. Closing the single stop sender wakes both workers at exit.
pub struct Workers {
    stop: Option<Sender<()>>,
    threads: Vec<thread::JoinHandle<()>>,
}

impl Workers {
    pub fn start(app: AppHandle) -> io::Result<Self> {
        let (sender, receiver) = bounded::<Packet>(1024);
        QUEUE
            .set(sender)
            .map_err(|_| io::Error::other("MIDI already initialized"))?;
        let (stop, done) = bounded::<()>(0);
        let mut workers = Self {
            stop: Some(stop),
            threads: Vec::new(),
        };
        let quit = done.clone();
        let output = app.clone();
        let packet_thread = thread::Builder::new()
            .name("midi-input".into())
            .spawn(move || {
                loop {
                    let (generation, bytes) = select_biased! {
                        recv(quit) -> _ => break,
                        recv(receiver) -> item => match item {
                            Ok(packet) => packet,
                            Err(_) => break,
                        },
                    };
                    if generation != GENERATION.load(Ordering::Acquire) {
                        continue;
                    }
                    if DROPPED.swap(false, Ordering::AcqRel) {
                        // A missing note-off can leave a sustained voice.
                        while receiver.try_recv().is_ok() {}
                        let _ = output.emit("midi-reset", ());
                        continue;
                    }
                    let _ = output.emit("midi", bytes);
                }
            })?;
        workers.threads.push(packet_thread);
        let monitor = thread::Builder::new()
            .name("midi-devices".into())
            .spawn(move || {
                let input = app.state::<Mutex<Input>>();
                let mut previous = ports();
                while done.recv_timeout(POLL) == Err(RecvTimeoutError::Timeout) {
                    let (current, lost) = {
                        let Ok(mut input) = input.lock() else { break };
                        // Serialize the device snapshot with opening an input,
                        // so an old scan cannot close a newly connected port.
                        let names = ports();
                        let lost = input.remove_missing(&names);
                        (names, lost)
                    };
                    if let Some(event) = change(&previous, &current, lost) {
                        let _ = app.emit("midi-ports-changed", event);
                    }
                    previous = current;
                }
                if let Ok(mut device) = input.lock() {
                    device.stopped = true;
                    let _ = device.disconnect();
                };
            })?;
        workers.threads.push(monitor);
        Ok(workers)
    }
}

impl Drop for Workers {
    fn drop(&mut self) {
        drop(self.stop.take());
        for thread in self.threads.drain(..) {
            let _ = thread.join();
        }
    }
}

// Opaque WinMM handle, never dereferenced. Only the input mutex owner
// can control it. The callback receives a generation number.
struct Device {
    handle: usize,
    name: String,
}

#[derive(Default)]
pub struct Input {
    active: Option<Device>,
    stopped: bool,
}

fn selection(names: &[String], index: i32, expected: Option<&str>) -> Result<String, String> {
    let name = names.get(index as usize).ok_or(CHANGED)?;
    if expected.is_some_and(|value| value != name) {
        return Err(CHANGED.into());
    }
    Ok(name.clone())
}

impl Input {
    fn remove_missing(&mut self, names: &[String]) -> Option<String> {
        let device = self.active.as_ref()?;
        let mut index = 0;
        // Ask for the live handle's current ID. Removing an unrelated port
        // earlier in the list can renumber the still-connected keyboard.
        if CLOSED.load(Ordering::Acquire) != GENERATION.load(Ordering::Acquire)
            && unsafe { midiInGetID(device.handle as HMIDIIN, &mut index) } == MMSYSERR_NOERROR
            && names.get(index as usize) == Some(&device.name)
        {
            return None;
        }
        let lost = device.name.clone();
        let _ = self.disconnect();
        // A removed driver's failed close must not block a future open.
        self.active = None;
        Some(lost)
    }

    fn disconnect(&mut self) -> Result<(), String> {
        let generation = GENERATION.fetch_add(1, Ordering::AcqRel);
        if let Some(device) = &self.active {
            if CLOSED.load(Ordering::Acquire) == generation {
                self.active = None;
                return Ok(());
            }
            let handle = device.handle as HMIDIIN;
            // SAFETY: handle came from a successful midiInOpen. No SysEx
            // buffers are submitted, so there are no buffer lifetimes to end.
            let code = unsafe {
                midiInStop(handle);
                midiInReset(handle);
                midiInClose(handle)
            };
            if !matches!(
                code,
                MMSYSERR_NOERROR | MMSYSERR_INVALHANDLE | MMSYSERR_NODRIVER
            ) {
                return Err(format!("Could not close the MIDI input (WinMM {code})."));
            }
            self.active = None;
        }
        Ok(())
    }

    pub fn connect(&mut self, index: i32, expected: Option<&str>) -> Result<(), String> {
        if index == -1 {
            return self.disconnect();
        }
        if self.stopped {
            return Err("MIDI unavailable".into());
        }
        let name = selection(&ports(), index, expected)?;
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
        self.active = Some(Device {
            handle: handle as usize,
            name,
        });
        // The device could have changed again during midiInOpen. Verify
        // the actual handle before allowing a single note into the app.
        if self.remove_missing(&ports()).is_some() {
            return Err(CHANGED.into());
        }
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
        assert!(input.connect(-2, None).is_err());
        assert!(input.connect(i32::MAX, None).is_err());
        input.connect(-1, None).unwrap();
        input.connect(-1, None).unwrap();
    }

    #[test]
    fn changing_ports_reports_loss_even_if_the_name_returns_between_polls() {
        let names = vec!["Piano".into()];
        assert!(change(&names, &names, None).is_none());
        let event = change(&[], &names, None).unwrap();
        assert!(!event.disconnected);
        let event = change(&names, &names, Some("Piano".into())).unwrap();
        assert!(event.disconnected);
        assert_eq!(event.name.as_deref(), Some("Piano"));
        assert!(
            change(&names, &[], Some("Piano".into()))
                .unwrap()
                .disconnected
        );
    }

    #[test]
    fn stale_port_number_cannot_select_another_keyboard() {
        let names = vec!["Organ".into(), " Piano ".into()];
        assert!(selection(&names, 0, Some(" Piano ")).is_err());
        assert!(selection(&names, 1, Some("Piano")).is_err());
        assert!(selection(&names, 2, None).is_err());
        assert_eq!(selection(&names, 1, Some(" Piano ")).unwrap(), " Piano ");
        assert_eq!(selection(&names, 0, None).unwrap(), "Organ");
    }
}
