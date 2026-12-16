#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager,
};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_deep_link::DeepLinkExt;
use tauri_plugin_global_shortcut::GlobalShortcutExt;
use tauri_plugin_shell::ShellExt;

fn focus_window(app: &tauri::AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

fn focus_and_emit_deeplink(app: &tauri::AppHandle, url: &str) {
    focus_window(app);
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.emit("desktop://deep-link", url.to_string());
    }
}

#[tauri::command]
fn focus_main_window(app: tauri::AppHandle) {
    focus_window(&app);
}

#[tauri::command]
fn open_os_permission_settings(app: tauri::AppHandle, kind: String) {
    let target = match kind.as_str() {
        "microphone" => {
            #[cfg(target_os = "macos")]
            {
                "x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone"
            }
            #[cfg(target_os = "windows")]
            {
                "ms-settings:privacy-microphone"
            }
            #[cfg(not(any(target_os = "macos", target_os = "windows")))]
            {
                "https://www.logicintelligencetechnologies.in/docs"
            }
        }
        _ => {
            #[cfg(target_os = "macos")]
            {
                "x-apple.systempreferences:com.apple.preference.notifications"
            }
            #[cfg(target_os = "windows")]
            {
                "ms-settings:notifications"
            }
            #[cfg(not(any(target_os = "macos", target_os = "windows")))]
            {
                "https://www.logicintelligencetechnologies.in/docs"
            }
        }
    };
    let _ = app.shell().open(target, None);
}

#[tauri::command]
fn update_global_shortcut(app: tauri::AppHandle, shortcut: String) -> Result<(), String> {
    let _ = app.global_shortcut().unregister_all();
    let handle = app.clone();
    app.global_shortcut()
        .on_shortcut(shortcut.as_str(), move |_app, _sc, _ev| {
            if let Some(win) = handle.get_webview_window("main") {
                match win.is_visible() {
                    Ok(true) if win.is_focused().unwrap_or(false) => {
                        let _ = win.hide();
                    }
                    _ => focus_window(&handle),
                }
            }
        })
        .map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            focus_main_window,
            open_os_permission_settings,
            update_global_shortcut
        ])
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            if let Some(url) = argv.iter().find(|arg| arg.starts_with("logic-si://")) {
                focus_and_emit_deeplink(app, url);
            } else {
                focus_window(app);
            }
        }))
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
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
                        let _ = apply_acrylic(&win, Some((255, 255, 255, 190)));
                    }
                }
            }

            // Native Menu Bar / System Tray with quick workspace controls
            let new_chat = MenuItemBuilder::with_id("new_chat", "New Chat").build(app)?;
            let quick_ask = MenuItemBuilder::with_id("quick_ask", "Focus Logic SI").build(app)?;
            let pause_notif = MenuItemBuilder::with_id("toggle_dnd", "Toggle Quiet Hours").build(app)?;
            let check_updates = MenuItemBuilder::with_id("check_updates", "Check Updates").build(app)?;
            let quit = MenuItemBuilder::with_id("quit", "Quit Logic SI").build(app)?;

            let tray_menu = MenuBuilder::new(app)
                .items(&[&new_chat, &quick_ask, &pause_notif, &check_updates, &quit])
                .build()?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&tray_menu)
                .tooltip("Logic Super Intelligence")
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "quit" => app.exit(0),
                    "new_chat" | "quick_ask" | "toggle_dnd" | "check_updates" => {
                        focus_window(app);
                        if let Some(win) = app.get_webview_window("main") {
                            let _ = win.emit("desktop://tray-action", event.id().as_ref().to_string());
                        }
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        ..
                    } = event
                    {
                        focus_window(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon().cloned() {
                tray_builder = tray_builder.icon(icon);
            }
            let _ = tray_builder.build(app);

            let handle = app.handle().clone();
            app.deep_link().on_open_url(move |event| {
                for url in event.urls() {
                    let s = url.as_str();
                    if s.starts_with("logic-si://") {
                        focus_and_emit_deeplink(&handle, s);
                    }
                }
            });

            // Register default global quick-launch shortcut (Cmd+Shift+L on macOS, Ctrl+Shift+L on Windows)
            let shortcut_handle = app.handle().clone();
            let _ = app
                .global_shortcut()
                .on_shortcut("CommandOrControl+Shift+L", move |_app, _shortcut, _event| {
                    if let Some(win) = shortcut_handle.get_webview_window("main") {
                        match win.is_visible() {
                            Ok(true) if win.is_focused().unwrap_or(false) => {
                                let _ = win.hide();
                            }
                            _ => focus_window(&shortcut_handle),
                        }
                    }
                });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error running Logic Super Intelligence desktop application");
}
