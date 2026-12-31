//! The StorySync desktop shell. It serves the exported web app from inside the binary and adds
//! what a browser tab cannot give: a window of its own, .storysync files that open in it, and on
//! Linux a recorder whose sound phones can play. The web app itself is unchanged.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{path::PathBuf, sync::Mutex};
use tauri::{
    ipc::Response,
    path::PathResolver,
    webview::{DownloadEvent, PermissionKind, PermissionResponse},
    AppHandle, Manager, RunEvent, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry,
};

/// The tape waiting to be opened, if the app was started by one.
#[derive(Default)]
struct Waiting(Mutex<Option<PathBuf>>);

fn is_tape(path: &PathBuf) -> bool {
    path.extension().is_some_and(|e| e.eq_ignore_ascii_case("storysync")) && path.is_file()
}

/// Hands the waiting tape's bytes to the page, once. Empty means there is none.
#[tauri::command]
fn take_tape(waiting: State<Waiting>) -> Result<Response, String> {
    match waiting.0.lock().unwrap().take() {
        Some(path) => std::fs::read(path).map(Response::new).map_err(|e| e.to_string()),
        None => Ok(Response::new(Vec::new())),
    }
}

#[cfg(feature = "probe")]
#[tauri::command]
fn probe_done(app: AppHandle, report: String) {
    if let Ok(path) = std::env::var("STORYSYNC_PROBE") {
        std::fs::write(path, report).expect("write the probe report");
    }
    app.exit(0);
}

fn open_window(app: &AppHandle, page: &str) -> tauri::Result<WebviewWindow> {
    let mut window = WebviewWindowBuilder::new(app, "main", WebviewUrl::App(page.into()))
        .title("StorySync")
        .inner_size(1280.0, 800.0)
        .min_inner_size(360.0, 560.0)
        .prevent_overflow()
        .center()
        // The website's offline helper. Windows would let it run here, and from the second start it
        // would answer for pages that are inside this program, from a network that has none of them.
        .initialization_script("delete Navigator.prototype.serviceWorker")
        .initialization_script(include_str!("open-tape.js"))
        .on_download(|view, event| {
            // Without this the webview drops saved tapes. They go where other downloads go.
            if let DownloadEvent::Requested { destination, .. } = event {
                if let (Some(dir), Some(name)) = (downloads(view.path()), destination.file_name()) {
                    *destination = free_name(dir.join(name));
                }
            }
            true
        })
        // Only the microphone: pictures come through the file picker. The system still asks first
        // on macOS and Windows.
        .on_permission_request(|_, kind| match kind {
            PermissionKind::Microphone => PermissionResponse::Allow,
            _ => PermissionResponse::Deny,
        });
    #[cfg(target_os = "linux")]
    {
        window = window.initialization_script(include_str!("linux-sound.js"));
    }
    #[cfg(target_os = "macos")]
    {
        window = window.initialization_script(include_str!("mac-sound.js"));
    }
    if cfg!(feature = "probe") && std::env::var_os("STORYSYNC_PROBE").is_some() {
        // A file named by STORYSYNC_SCRIPT runs instead of the probe: it drives the app for a test.
        let script = std::env::var("STORYSYNC_SCRIPT").ok().and_then(|p| std::fs::read_to_string(p).ok());
        window = window.initialization_script(script.as_deref().unwrap_or(include_str!("probe.js")));
    }
    let window = window.build()?;
    #[cfg(target_os = "linux")]
    window.with_webview(|view| {
        use webkit2gtk::{SettingsExt, WebViewExt};
        // Recording is on by default now. Older versions of WebKitGTK shipped with it off.
        if let Some(settings) = WebViewExt::settings(&view.inner()) {
            settings.set_enable_media_stream(true);
        }
    })?;
    Ok(window)
}

/// The system's Downloads folder, or `Downloads` in the home folder where the system names none
/// (a Linux without xdg-user-dirs).
fn downloads(paths: &PathResolver<Wry>) -> Option<PathBuf> {
    let dir = paths.download_dir().or_else(|_| paths.home_dir().map(|home| home.join("Downloads"))).ok()?;
    std::fs::create_dir_all(&dir).ok()?;
    Some(dir)
}

/// `story.storysync`, then `story (1).storysync`: never write over a tape someone already saved.
fn free_name(path: PathBuf) -> PathBuf {
    let stem = path.file_stem().unwrap_or_default().to_string_lossy().into_owned();
    let ext = path.extension().map(|e| format!(".{}", e.to_string_lossy())).unwrap_or_default();
    std::iter::once(path.clone())
        .chain((1..).map(|n| path.with_file_name(format!("{stem} ({n}){ext}"))))
        .find(|p| !p.exists())
        .unwrap_or(path)
}

fn main() {
    let tape = std::env::args_os().skip(1).map(PathBuf::from).find(is_tape);
    let first_page = if tape.is_some() { "read" } else { "index.html" };
    let builder = tauri::Builder::default().manage(Waiting(Mutex::new(tape)));
    #[cfg(not(feature = "probe"))]
    let builder = builder.invoke_handler(tauri::generate_handler![take_tape]);
    #[cfg(feature = "probe")]
    let builder = builder.invoke_handler(tauri::generate_handler![take_tape, probe_done]);

    builder
        .setup(move |app| {
            open_window(app.handle(), first_page)?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("start StorySync")
        .run(|_app, _event| {
            // macOS hands over double-clicked files as an event, not as an argument.
            #[cfg(target_os = "macos")]
            if let RunEvent::Opened { urls } = _event {
                if let Some(path) = urls.iter().filter_map(|u| u.to_file_path().ok()).find(is_tape) {
                    *_app.state::<Waiting>().0.lock().unwrap() = Some(path);
                    if let Some(window) = _app.get_webview_window("main") {
                        let _ = window.eval("location.assign('/read')");
                    }
                }
            }
            #[cfg(not(target_os = "macos"))]
            let _ = RunEvent::Ready;
        });
}
