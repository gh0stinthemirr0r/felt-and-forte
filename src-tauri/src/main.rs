#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod midi;
mod studio;

use std::sync::Mutex;
use studio::{Snapshot, Studio};
use tauri::{webview::NewWindowResponse, Emitter, Manager, State, Url, WebviewWindowBuilder};

#[tauri::command(async)]
fn read_studio(store: State<'_, Mutex<Studio>>) -> Result<Snapshot, String> {
    store.lock().map_err(|_| "Studio unavailable")?.read()
}

#[tauri::command(async)]
fn write_studio(
    store: State<'_, Mutex<Studio>>,
    app: tauri::AppHandle,
    data: String,
    expected: u64,
) -> Result<u64, String> {
    let store = store.lock().map_err(|_| "Studio unavailable")?;
    let result = store.write(&data, expected)?;
    if !result.backed_up {
        // The primary commit succeeded. Never tell the client to retry it.
        let _ = app.emit("studio-backup-failed", result.revision);
    }
    Ok(result.revision)
}

#[tauri::command(async)]
fn midi_ports() -> Vec<String> {
    midi::ports()
}

#[tauri::command]
fn piano_fullscreen(window: tauri::WebviewWindow, enabled: bool) -> Result<(), String> {
    window.set_fullscreen(enabled).map_err(|e| e.to_string())
}

#[tauri::command(async)]
fn midi_connect(
    input: State<'_, Mutex<midi::Input>>,
    index: i32,
    expected: Option<String>,
) -> Result<(), String> {
    input
        .lock()
        .map_err(|_| "MIDI unavailable")?
        .connect(index, expected.as_deref())
}

fn can_navigate(url: &Url, dev: bool) -> bool {
    if !url.username().is_empty() || url.password().is_some() {
        return false;
    }
    let (host, port) = if dev {
        ("localhost", Some(5173))
    } else {
        ("tauri.localhost", None)
    };
    url.scheme() == "http" && url.host_str() == Some(host) && url.port() == port
}

fn fit_axis(inner: u32, outer: u32, available: u32) -> u32 {
    inner.saturating_sub(outer.saturating_sub(available)).max(1)
}

fn main() {
    let app = tauri::Builder::default()
        .manage(Mutex::new(midi::Input::default()))
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .invoke_handler(tauri::generate_handler![
            read_studio,
            write_studio,
            piano_fullscreen,
            midi_ports,
            midi_connect
        ])
        .setup(|app| {
            let folder = app.path().app_local_data_dir()?;
            app.manage(Mutex::new(Studio::new(folder)));
            let config = &app.config().app.windows[0];
            let window = WebviewWindowBuilder::from_config(app, config)?
                .visible(false)
                .on_navigation(|url| can_navigate(url, tauri::is_dev()))
                .on_new_window(|_, _| NewWindowResponse::Deny)
                .build()?;
            // Measure the actual Windows frame at this monitor's DPI before showing it.
            if let Some(monitor) = window.current_monitor()? {
                let area = monitor.work_area().size;
                let inner = window.inner_size()?;
                let outer = window.outer_size()?;
                let size = tauri::PhysicalSize::new(
                    fit_axis(inner.width, outer.width, area.width),
                    fit_axis(inner.height, outer.height, area.height),
                );
                if size != inner {
                    let limit = size.to_logical::<f64>(monitor.scale_factor());
                    window.set_min_size(Some(tauri::LogicalSize::new(
                        config.min_width.unwrap_or_default().min(limit.width),
                        config.min_height.unwrap_or_default().min(limit.height),
                    )))?;
                    window.set_size(size)?;
                    window.center()?;
                }
            }
            window.show()?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Felt & Forte could not start");
    let mut workers = Some(midi::Workers::start(app.handle().clone()).expect("MIDI unavailable"));
    app.run(move |_, event| {
        if matches!(event, tauri::RunEvent::Exit) {
            drop(workers.take());
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn startup_fits_frame_and_taskbar_at_native_and_scaled_dpi() {
        assert_eq!(fit_axis(1440, 1456, 1366), 1350);
        assert_eq!(fit_axis(930, 969, 768 - 48), 681);
        assert_eq!(fit_axis(1395, 1454, 768 - 72), 637);
        assert_eq!(fit_axis(930, 969, 1080 - 48), 930);
    }

    #[test]
    fn only_the_configured_studio_origin_can_open() {
        for (url, prod, dev) in [
            ("http://tauri.localhost/index.html#home", true, false),
            ("http://localhost:5173/", false, true),
            ("http://localhost:5174/", false, false),
            ("http://tauri.localhost:5173/", false, false),
            ("http://tauri.localhost.example.com", false, false),
            ("https://example.com/", false, false),
            ("file:///C:/index.html", false, false),
            ("data:text/plain,x", false, false),
        ] {
            let url = Url::parse(url).unwrap();
            assert_eq!(can_navigate(&url, false), prod);
            assert_eq!(can_navigate(&url, true), dev);
        }
    }
}
