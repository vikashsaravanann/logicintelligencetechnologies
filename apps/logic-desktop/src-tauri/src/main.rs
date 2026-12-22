#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    io::{Read, Write},
    net::TcpListener,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};

use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager,
};
use tauri_plugin_autostart::MacosLauncher;
use tauri_plugin_deep_link::DeepLinkExt;
use tauri_plugin_global_shortcut::GlobalShortcutExt;
use tauri_plugin_shell::ShellExt;

struct OAuthLoopbackState(Mutex<Option<Arc<AtomicBool>>>);

fn constant_time_eq(a: &str, b: &str) -> bool {
    let ab = a.as_bytes();
    let bb = b.as_bytes();
    if ab.len() != bb.len() || ab.is_empty() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in ab.iter().zip(bb.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(h), Some(l)) = (
                (bytes[i + 1] as char).to_digit(16),
                (bytes[i + 2] as char).to_digit(16),
            ) {
                out.push((h * 16 + l) as u8);
                i += 3;
                continue;
            }
        }
        out.push(if bytes[i] == b'+' { b' ' } else { bytes[i] });
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn parse_loopback_callback_query(target: &str) -> Option<(String, String)> {
    let (path, query) = target.split_once('?')?;
    if path != "/auth/callback" {
        return None;
    }
    let mut ticket = None;
    let mut state = None;
    for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            let val = percent_decode(v);
            if k == "ticket" && !val.is_empty() {
                ticket = Some(val);
            } else if k == "state" && !val.is_empty() {
                state = Some(val);
            }
        }
    }
    Some((ticket?, state?))
}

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

fn is_valid_haptic_pattern(pattern: &str) -> bool {
    matches!(pattern, "generic" | "alignment" | "level_change")
}

#[tauri::command]
fn trigger_haptic(pattern: String) {
    if !is_valid_haptic_pattern(&pattern) {
        return;
    }
    #[cfg(target_os = "macos")]
    {
        use objc2_app_kit::{
            NSHapticFeedbackManager, NSHapticFeedbackPattern, NSHapticFeedbackPerformanceTime,
            NSHapticFeedbackPerformer,
        };

        let resolved = match pattern.as_str() {
            "alignment" => NSHapticFeedbackPattern::Alignment,
            "level_change" => NSHapticFeedbackPattern::LevelChange,
            _ => NSHapticFeedbackPattern::Generic,
        };
        let performer = NSHapticFeedbackManager::defaultPerformer();
        performer
            .performFeedbackPattern_performanceTime(resolved, NSHapticFeedbackPerformanceTime::Now);
    }

    #[cfg(not(target_os = "macos"))]
    let _ = pattern;
}

fn is_supported_deeplink(url: &str) -> bool {
    url.starts_with("logic-si://")
}

fn is_tray_forward_action(id: &str) -> bool {
    matches!(
        id,
        "new_chat" | "quick_ask" | "toggle_dnd" | "check_updates"
    )
}

fn os_permission_settings_target(kind: &str) -> &'static str {
    match kind {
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
    }
}

#[tauri::command]
#[allow(deprecated)]
fn open_os_permission_settings(app: tauri::AppHandle, kind: String) {
    let target = os_permission_settings_target(kind.as_str());
    let _ = app.shell().open(target, None);
}

#[tauri::command]
fn update_global_shortcut(app: tauri::AppHandle, shortcut: String) -> Result<(), String> {
    let _ = app.global_shortcut().unregister_all();
    let handle = app.clone();
    app.global_shortcut()
        .on_shortcut(shortcut.as_str(), move |_app, _sc, ev| {
            if ev.state() != tauri_plugin_global_shortcut::ShortcutState::Pressed {
                return;
            }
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

#[tauri::command]
fn cancel_oauth_loopback_listener(loopback: tauri::State<'_, OAuthLoopbackState>) {
    if let Ok(mut guard) = loopback.0.lock() {
        if let Some(prev) = guard.take() {
            prev.store(true, Ordering::Relaxed);
        }
    }
}

#[tauri::command]
fn start_oauth_loopback_listener(
    app: tauri::AppHandle,
    loopback: tauri::State<'_, OAuthLoopbackState>,
    state: String,
) -> Result<u16, String> {
    if state.len() < 16 || state.len() > 200 {
        return Err("Invalid OAuth state parameter".into());
    }

    let listener = TcpListener::bind(("127.0.0.1", 0)).map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    listener.set_nonblocking(true).map_err(|e| e.to_string())?;

    let cancelled = Arc::new(AtomicBool::new(false));
    if let Ok(mut guard) = loopback.0.lock() {
        if let Some(prev) = guard.take() {
            prev.store(true, Ordering::Relaxed);
        }
        *guard = Some(Arc::clone(&cancelled));
    }

    std::thread::spawn(move || {
        let deadline = Instant::now() + Duration::from_secs(300);
        let ok_html = concat!(
            "<!doctype html><html><head><meta charset='utf-8'><title>Signed in</title></head>",
            "<body style='margin:0;font-family:-apple-system,BlinkMacSystemFont,sans-serif;",
            "background:#fff;color:#121826;display:grid;place-items:center;min-height:100vh'>",
            "<div style='text-align:center;padding:32px;border:1px solid #DFE7EF;border-radius:20px;",
            "box-shadow:0 20px 50px rgba(11,37,69,.1);max-width:400px'>",
            "<h1 style='margin:0 0 8px;font-size:20px;color:#0B2545'>Signed in cleanly</h1>",
            "<p style='margin:0;font-size:13px;color:#52677C'>",
            "Returning to Logic Super Intelligence. You may close this browser tab.</p>",
            "<script>setTimeout(function(){try{window.close()}catch(e){}},450)</script>",
            "</div></body></html>"
        );

        while !cancelled.load(Ordering::Relaxed) && Instant::now() < deadline {
            match listener.accept() {
                Ok((mut stream, _)) => {
                    let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
                    let mut buf = [0u8; 4096];
                    let n = stream.read(&mut buf).unwrap_or(0);
                    let req = String::from_utf8_lossy(&buf[..n]);
                    let first_line = req.lines().next().unwrap_or("");
                    let target = first_line.split_whitespace().nth(1).unwrap_or("");

                    if let Some((ticket, cb_state)) = parse_loopback_callback_query(target) {
                        if constant_time_eq(&cb_state, &state) {
                            let resp = format!(
                                "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
                                ok_html.len(),
                                ok_html
                            );
                            let _ = stream.write_all(resp.as_bytes());
                            let _ = stream.flush();
                            focus_window(&app);
                            if let Some(win) = app.get_webview_window("main") {
                                let _ = win.emit(
                                    "desktop://oauth-ticket",
                                    serde_json::json!({ "ticket": ticket, "state": cb_state }),
                                );
                            }
                            break;
                        } else {
                            let body = "State mismatch";
                            let resp = format!(
                                "HTTP/1.1 400 Bad Request\r\nContent-Type: text/plain\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                                body.len(),
                                body
                            );
                            let _ = stream.write_all(resp.as_bytes());
                        }
                    } else {
                        let _ = stream
                            .write_all(b"HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n");
                    }
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    std::thread::sleep(Duration::from_millis(25));
                }
                Err(_) => break,
            }
        }
    });

    Ok(port)
}

fn main() {
    tauri::Builder::default()
        .manage(OAuthLoopbackState(Mutex::new(None)))
        .invoke_handler(tauri::generate_handler![
            focus_main_window,
            trigger_haptic,
            open_os_permission_settings,
            update_global_shortcut,
            start_oauth_loopback_listener,
            cancel_oauth_loopback_listener
        ])
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            if let Some(url) = argv.iter().find(|arg| is_supported_deeplink(arg)) {
                focus_and_emit_deeplink(app, url);
            } else {
                focus_window(app);
            }
        }))
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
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
            let pause_notif =
                MenuItemBuilder::with_id("toggle_dnd", "Toggle Quiet Hours").build(app)?;
            let check_updates =
                MenuItemBuilder::with_id("check_updates", "Check Updates").build(app)?;
            let quit = MenuItemBuilder::with_id("quit", "Quit Logic SI").build(app)?;

            let tray_menu = MenuBuilder::new(app)
                .items(&[&new_chat, &quick_ask, &pause_notif, &check_updates, &quit])
                .build()?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&tray_menu)
                .tooltip("Logic Super Intelligence")
                .on_menu_event(|app, event| {
                    let id = event.id().as_ref();
                    if id == "quit" {
                        app.exit(0);
                    } else if is_tray_forward_action(id) {
                        focus_window(app);
                        if let Some(win) = app.get_webview_window("main") {
                            let _ = win.emit("desktop://tray-action", id.to_string());
                        }
                    }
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

            // Installed Windows/Linux builds must register logic-si:// at runtime too,
            // otherwise the browser sign-in can't hand back to the app.
            #[cfg(any(windows, target_os = "linux"))]
            {
                let _ = app.deep_link().register_all();
            }

            let handle = app.handle().clone();
            app.deep_link().on_open_url(move |event| {
                for url in event.urls() {
                    let s = url.as_str();
                    if is_supported_deeplink(s) {
                        focus_and_emit_deeplink(&handle, s);
                    }
                }
            });

            // Register default global quick-launch shortcut (Cmd+Shift+L on macOS, Ctrl+Shift+L on Windows)
            let shortcut_handle = app.handle().clone();
            let _ = app.global_shortcut().on_shortcut(
                "CommandOrControl+Shift+L",
                move |_app, _shortcut, event| {
                    if event.state() != tauri_plugin_global_shortcut::ShortcutState::Pressed {
                        return;
                    }
                    if let Some(win) = shortcut_handle.get_webview_window("main") {
                        match win.is_visible() {
                            Ok(true) if win.is_focused().unwrap_or(false) => {
                                let _ = win.hide();
                            }
                            _ => focus_window(&shortcut_handle),
                        }
                    }
                },
            );

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error running Logic Super Intelligence desktop application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_supported_deeplink_scheme() {
        assert!(is_supported_deeplink("logic-si://auth/callback?code=abc"));
        assert!(!is_supported_deeplink("https://evil.example/logic-si://"));
        assert!(!is_supported_deeplink("javascript:alert(1)"));
    }

    #[test]
    fn resolves_os_permission_settings_targets() {
        let mic = os_permission_settings_target("microphone");
        let notif = os_permission_settings_target("notifications");
        assert!(!mic.is_empty());
        assert!(!notif.is_empty());
        assert_ne!(mic, notif);
    }

    #[test]
    fn identifies_forwardable_tray_actions() {
        assert!(is_tray_forward_action("new_chat"));
        assert!(is_tray_forward_action("quick_ask"));
        assert!(is_tray_forward_action("toggle_dnd"));
        assert!(is_tray_forward_action("check_updates"));
        assert!(!is_tray_forward_action("quit"));
        assert!(!is_tray_forward_action("unknown"));
    }

    #[test]
    fn parses_loopback_callback_and_checks_state() {
        let parsed =
            parse_loopback_callback_query("/auth/callback?ticket=tok_123%2Babc&state=st_999");
        assert_eq!(parsed, Some(("tok_123+abc".into(), "st_999".into())));
        assert_eq!(parse_loopback_callback_query("/favicon.ico"), None);
        assert!(constant_time_eq("abc123", "abc123"));
        assert!(!constant_time_eq("abc123", "abc124"));
        assert!(!constant_time_eq("", ""));
    }

    #[test]
    fn validates_macos_haptic_patterns() {
        assert!(is_valid_haptic_pattern("generic"));
        assert!(is_valid_haptic_pattern("alignment"));
        assert!(is_valid_haptic_pattern("level_change"));
        assert!(!is_valid_haptic_pattern("invalid"));
    }
}
