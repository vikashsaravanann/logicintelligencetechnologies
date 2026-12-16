#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Emitter, Manager};
use tauri_plugin_deep_link::DeepLinkExt;
use tauri_plugin_global_shortcut::GlobalShortcutExt;

fn focus_and_emit_deeplink(app: &tauri::AppHandle, url: &str) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
        let _ = win.emit("desktop://deep-link", url.to_string());
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            if let Some(url) = argv.iter().find(|arg| arg.starts_with("logic-si://")) {
                focus_and_emit_deeplink(app, url);
            } else if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.set_focus();
            }
        }))
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Focused(focused) = event {
                let _ = window.emit("desktop://focus", focused);
            }
        })
        .setup(|app| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.set_title("Logic Super Intelligence");

                #[cfg(target_os = "macos")]
                {
                    use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial};
                    let _ = apply_vibrancy(
                        &win,
                        NSVisualEffectMaterial::UnderWindowBackground,
                        None,
                        Some(16.0),
                    );
                }

                #[cfg(target_os = "windows")]
                {
                    use window_vibrancy::{apply_acrylic, apply_mica};
                    if apply_mica(&win, None).is_err() {
                        let _ = apply_acrylic(&win, Some((16, 16, 22, 160)));
                    }
                }
            }

            let handle = app.handle().clone();
            app.deep_link().on_open_url(move |event| {
                for url in event.urls() {
                    let s = url.as_str();
                    if s.starts_with("logic-si://") {
                        focus_and_emit_deeplink(&handle, s);
                    }
                }
            });

            // Register global quick-launch shortcut (Cmd+Shift+L on macOS, Ctrl+Shift+L on Windows)
            let shortcut_handle = app.handle().clone();
            let _ = app
                .global_shortcut()
                .on_shortcut("CommandOrControl+Shift+L", move |_app, _shortcut, _event| {
                    if let Some(win) = shortcut_handle.get_webview_window("main") {
                        match win.is_visible() {
                            Ok(true) if win.is_focused().unwrap_or(false) => {
                                let _ = win.hide();
                            }
                            _ => {
                                let _ = win.show();
                                let _ = win.unminimize();
                                let _ = win.set_focus();
                            }
                        }
                    }
                });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error running Logic Super Intelligence desktop application");
}
