#[cfg(unix)]
pub mod app_activity;
mod audio;
#[cfg_attr(not(target_os = "linux"), allow(dead_code, unused_imports))]
mod cert_trust;
mod commands;
#[cfg(target_os = "linux")]
mod gfx;
mod i18n;
mod lowmem;
mod nav_fail;
mod oidc_handoff;
mod server_list;
mod server_manager;
mod state;
mod theme_icon;
mod tray;
mod updates;

use state::AppState;
use tauri::Manager;
use tauri_plugin_store::StoreExt;

pub fn run() {
    #[cfg(target_os = "linux")]
    gfx::prepare();
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::Builder::new().dbus_id(std::env::var("FLATPAK_ID").unwrap_or_else(|_| "com.haven.desktop".into())).callback(|app, _argv, _cwd| {
            // A second launch (taskbar pin, Start menu) focuses the running app
            // instead of booting a second copy, like Electron's requestSingleInstanceLock.
            tray::show_window(app, false);
        }).build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, Some(vec!["--hidden"])))
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            commands::i18n_get_state,
            commands::i18n_set_language,
            commands::i18n_refresh_automatic,
            commands::server_detect,
            commands::server_start,
            commands::server_stop,
            commands::server_status,
            commands::server_browse,
            commands::server_check_health,
            commands::settings_get,
            commands::settings_set,
            commands::app_version,
            commands::nav_open_app,
            commands::nav_back_to_welcome,
            commands::nav_switch_server,
            commands::nav_change_primary_server,
            nav_fail::nav_page_ready,
            nav_fail::nav_connection_info,
            commands::window_minimize,
            commands::window_maximize,
            commands::window_close,
            commands::window_enter_fullscreen,
            commands::window_leave_fullscreen,
            commands::open_external,
            commands::notify,
            commands::notification_badge,
            commands::get_server_badges,
            commands::report_known_server_urls,
            commands::server_history_get,
            commands::server_history_add,
            commands::server_history_remove,
            commands::server_history_update_name,
            commands::server_list_get,
            commands::server_list_set_order,
            updates::update_state,
            updates::update_download,
            updates::update_install,
            updates::update_dismiss,
            commands::desktop_get_prefs,
            commands::desktop_set_start_on_login,
            commands::desktop_set_start_hidden,
            commands::desktop_set_minimize_to_tray,
            commands::desktop_set_flash_taskbar,
            commands::desktop_set_force_sdr,
            commands::desktop_set_hide_menu_bar,
            commands::desktop_set_disable_gpu_vsync,
            commands::desktop_set_unlimit_frame_rate,
            commands::shortcuts_get,
            commands::shortcuts_register,
            commands::music_media_keys,
            commands::server_mute_get_all,
            commands::server_mute_set,
            commands::app_activity_status,
            commands::app_activity_enable,
            commands::app_activity_disable,
            commands::clipboard_write_text,
            commands::clipboard_write_image,
            commands::clipboard_read_image,
            commands::clipboard_read_files,
            commands::save_image,
            commands::read_file_for_upload,
            commands::pick_files_for_upload,
            commands::audio_is_supported,
            commands::audio_get_apps,
            commands::audio_start_capture,
            commands::audio_stop_capture,
            commands::dialog_alert,
            commands::dialog_confirm,
            commands::dialog_prompt,
            commands::get_inject_script,
            oidc_handoff::oidc_start_browser,
            theme_icon::theme_colors,
        ])
        .setup(|app| {
            // Ensure store file exists with defaults
            let _ = app.store("haven-desktop.json")?;
            state::ensure_defaults(app.handle())?;
            state::refresh_locale(app.handle())?;
            tray::setup_tray(app.handle())?;
            #[cfg(target_os = "macos")]
            {
                if let Ok(menu) = tauri::menu::Menu::default(app.handle()) {
                    let _ = app.set_menu(menu);
                }
            }
            {
                let (bg, fg) = theme_icon::stored(app.handle());
                theme_icon::apply(app.handle(), bg, fg);
            }
            cert_trust::migrate(app.handle());
            cert_trust::init(app.handle());
            #[cfg(target_os = "linux")]
            nav_fail::watch_network(app.handle());
            updates::start(app.handle().clone());
            // Saved mute / deafen / push-to-talk keys were only registered when
            // the settings page re-saved them, so after a restart they did nothing.
            let _ = commands::shortcuts_register(app.handle().clone(), serde_json::json!({}));
            if let Some(welcome) = app.get_webview_window("welcome") {
                commands::attach_cert_trust(&welcome);
            }

            // Welcome starts hidden so skipWelcome never flashes Host / Join.
            let hidden = std::env::args().any(|a| a == "--hidden") && state::get_bool(app.handle(), "startHidden").unwrap_or(false);
            let _ = state::get_bool(app.handle(), "startOnLogin").map(|on| commands::set_autostart(app.handle(), on, true));
            let prefs = state::get_user_prefs(app.handle())?;
            let skip = prefs
                .get("skipWelcome")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            let remembered = prefs
                .get("serverUrl")
                .and_then(|v| v.as_str())
                .filter(|s| !s.is_empty())
                .map(str::to_string);
            if skip {
                if let Some(url) = remembered {
                    let handle = app.handle().clone();
                    std::thread::spawn(move || {
                        // A failure here used to leave nothing but a tray icon.
                        if commands::open_app_window(&handle, &url).is_err() {
                            if let Some(welcome) = handle.get_webview_window("welcome") {
                                let _ = welcome.show();
                                let _ = welcome.set_focus();
                            }
                        } else if hidden {
                            let _ = handle.get_webview_window("main").map(|m| m.hide());
                        }
                    });
                } else if let Some(welcome) = app.get_webview_window("welcome") {
                    let _ = welcome.show();
                    let _ = welcome.set_focus();
                }
            } else if let Some(welcome) = app.get_webview_window("welcome").filter(|_| !hidden) {
                let _ = welcome.show();
                let _ = welcome.set_focus();
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            // Persist the main window size so the next launch reopens at it
            // (the Electron app saved windowBounds; the store key was read but never written).
            if window.label() == "main" {
                if let tauri::WindowEvent::Resized(_) = event {
                    if let (Ok(size), Ok(scale)) = (window.inner_size(), window.scale_factor()) {
                        let (w, h) = ((size.width as f64 / scale) as u64, (size.height as f64 / scale) as u64);
                        if w >= 640 && h >= 480 && !window.is_maximized().unwrap_or(false) {
                            let _ = state::store(window.app_handle()).map(|s| s.set("windowBounds", serde_json::json!({ "width": w, "height": h })));
                        }
                    }
                }
            }
            if window.label() == "main" {
                let main = window.app_handle().get_webview_window("main");
                match event {
                    tauri::WindowEvent::Focused(f) => { if let Some(w) = &main { if *f { lowmem::set_low_memory(w, false); let _ = w.request_user_attention(None); let _ = cfg!(target_os = "linux").then(|| w.as_ref().set_focus()); } let _ = w.eval(&format!("window.__havenFocus&&window.__havenFocus({f})")); } }
                    tauri::WindowEvent::Resized(_) if window.is_minimized().unwrap_or(false) => { if let Some(w) = &main { lowmem::set_low_memory(w, true); if tray::hides_on_minimize(state::get_bool(window.app_handle(), "minimizeToTray").unwrap_or(false), cfg!(target_os = "windows")) { let _ = window.hide(); let _ = w.eval("window.__havenFocus&&window.__havenFocus(false)"); } } }
                    _ => {}
                }
            }
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                if window.label() == "main" {
                    let returning = *app.state::<state::AppState>().returning_to_welcome.lock();
                    if returning {
                        *app.state::<state::AppState>().returning_to_welcome.lock() = false;
                        return;
                    }
                    if let Ok(true) = state::get_bool(app, "minimizeToTray") {
                        api.prevent_close();
                        let _ = window.hide();
                        if let Some(w) = app.get_webview_window("main") {
                            lowmem::set_low_memory(&w, true);
                            let _ = w.eval("window.__havenFocus&&window.__havenFocus(false)");
                        }
                        return;
                    }
                    tray::quit_app(app);
                    return;
                }
                if window.label() == "welcome" && app.get_webview_window("main").is_none() {
                    tray::quit_app(app);
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Haven Desktop");
}
