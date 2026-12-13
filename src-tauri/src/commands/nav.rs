use crate::state::{self, AppState};
use once_cell::sync::Lazy;
use parking_lot::Mutex;
use serde_json::json;
use std::sync::atomic::{AtomicU32, Ordering};
use std::time::{Duration, Instant};
use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder};
use url::Url;

#[derive(Clone, Debug)]
struct SignInState {
    started: Instant,
    until: Instant,
    provider_origin: Option<String>,
}
static SIGN_IN: Lazy<Mutex<Option<SignInState>>> = Lazy::new(|| Mutex::new(None));
const SIGN_IN_WINDOW: Duration = Duration::from_secs(300);
const SIGN_IN_REDIRECT_WINDOW: Duration = Duration::from_secs(30);
fn clear_sign_in() {
    *SIGN_IN.lock() = None;
}
fn begin_sign_in(now: Instant) {
    *SIGN_IN.lock() = Some(SignInState {
        started: now,
        until: now + SIGN_IN_WINDOW,
        provider_origin: None,
    });
}
fn check_sign_in_navigation(state: &mut Option<SignInState>, url: &Url, now: Instant) -> bool {
    if !matches!(url.scheme(), "http" | "https") {
        return false;
    }
    let Some(s) = state.as_mut() else {
        return false;
    };
    if now > s.until {
        *state = None;
        return false;
    }
    let origin = url.origin().ascii_serialization();
    match &s.provider_origin {
        None => {
            if now.saturating_duration_since(s.started) <= SIGN_IN_REDIRECT_WINDOW {
                s.provider_origin = Some(origin);
                true
            } else {
                *state = None;
                false
            }
        }
        Some(pinned) => pinned == &origin,
    }
}
const INJECT_SCRIPT: &str = include_str!("../../inject/app-bridge.js");
const POPUP_CLOSE_TITLE: &str = "\u{2063}haven-popup-close";
const POPUP_CLOSE_SCRIPT: &str = "(()=>{const c=window.close.bind(window);window.close=function(){if(window.top===window)document.title='\\u2063haven-popup-close';c();};})();";

/// Must match `additionalBrowserArgs` on the welcome window in tauri.conf.json,
/// because WebView2 only honours the args of the first webview it creates.
/// Certificates are not waved through here: WebView2 verifies them against the
/// Windows store and `cert_trust` decides about the ones it rejects.
#[cfg(windows)]
pub const BROWSER_ARGS: &str =
    "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection";

/// Embed origins the Haven web UI loads in iframes / navigations.
const EMBED_ORIGINS: [&str; 5] = [
    "https://w.soundcloud.com",
    "https://open.spotify.com",
    "https://www.youtube.com",
    "https://www.youtube-nocookie.com",
    "https://challenges.cloudflare.com",
];
#[cfg(target_os = "macos")]
const MACOS_SAFARI_UA: &str = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Safari/605.1.15";
fn is_cloudflare_embed(url: &Url) -> bool {
    url.scheme() == "https" && url.host_str().map(|h| h == "challenges.cloudflare.com" || h == "turnstile.cloudflare.com" || h.ends_with(".cloudflare.com") || h.ends_with(".cloudflareinsights.com")).unwrap_or(false)
}

// Certificates the system trusts load as usual on every platform. The ones it
// rejects go to `cert_trust`: WebKitGTK's TLS error signal on Linux, WebView2's
// ServerCertificateErrorDetected on Windows and the WKWebView server-trust
// challenge on macOS (native/src/macos/macos_ssl.mm).
pub fn attach_cert_trust(window: &tauri::WebviewWindow) {
    #[cfg(target_os = "linux")]
    {
        use webkit2gtk::{SettingsExt, WebViewExt};
        let (app, label) = (window.app_handle().clone(), window.label().to_string());
        let _ = window.with_webview(move |w| {
            crate::cert_trust::attach(&w.inner(), app.clone(), label.clone());
            let _ = (label == "main").then(|| crate::cert_trust::prewarm(&w.inner(), &app));
            if let Some(settings) = w.inner().settings() {
                settings.set_enable_webrtc(true);
                settings.set_enable_media_stream(true);
                settings.set_javascript_can_open_windows_automatically(true);
            }
            attach_script_dialogs(&w.inner());
        });
    }
    #[cfg(any(windows, target_os = "macos"))]
    crate::cert_trust::attach(window);
    #[cfg(not(any(windows, target_os = "linux", target_os = "macos")))]
    let _ = window;
}

/// alert / confirm / prompt as real GTK dialogs. WebKitGTK's own in-view
/// overlay never appeared in this app, so confirm() answered on its own and
/// Haven's "remove server?" / "delete user?" checks never really asked.
/// Answering from the signal keeps the page's call synchronous, like a browser.
#[cfg(target_os = "linux")]
fn attach_script_dialogs(view: &webkit2gtk::WebView) {
    use gtk::prelude::*;
    use webkit2gtk::{ScriptDialogType, WebViewExt};
    view.connect_script_dialog(|view, dialog| {
        let kind = dialog.dialog_type();
        let message = dialog.message().map(|m| m.to_string()).unwrap_or_default();
        let parent = view.toplevel().and_then(|t| t.downcast::<gtk::Window>().ok());
        let (msg_type, buttons) = match kind {
            ScriptDialogType::Alert => (gtk::MessageType::Info, gtk::ButtonsType::Ok),
            _ => (gtk::MessageType::Question, gtk::ButtonsType::OkCancel),
        };
        let md = gtk::MessageDialog::new(
            parent.as_ref(),
            gtk::DialogFlags::MODAL | gtk::DialogFlags::DESTROY_WITH_PARENT,
            msg_type,
            buttons,
            &message,
        );
        md.set_title("Haven");
        let entry = (kind == ScriptDialogType::Prompt).then(|| {
            let entry = gtk::Entry::new();
            entry.set_text(dialog.prompt_get_default_text().as_deref().unwrap_or(""));
            entry.set_activates_default(true);
            md.content_area().pack_end(&entry, false, false, 6);
            entry.show();
            entry
        });
        md.set_default_response(gtk::ResponseType::Ok);
        let ok = md.run() == gtk::ResponseType::Ok;
        match kind {
            ScriptDialogType::Confirm | ScriptDialogType::BeforeUnloadConfirm => {
                dialog.confirm_set_confirmed(ok)
            }
            // Leaving the text unset is how WebKit reports a cancelled prompt (null).
            ScriptDialogType::Prompt if ok => {
                if let Some(entry) = &entry {
                    dialog.prompt_set_text(&entry.text());
                }
            }
            _ => {}
        }
        unsafe { md.destroy() };
        true
    });
}

fn same_origin(url: &Url, server: &str) -> bool {
    Url::parse(server)
        .map(|s| s.origin() == url.origin())
        .unwrap_or(false)
}

/// Keep the main webview on the active Haven server (or a known embed);
/// anything else opens in the system browser, like the Electron `will-navigate`.
pub fn allow_navigation(app: &AppHandle, url: &Url) -> bool {
    if crate::nav_fail::is_haven_nav_url(url) {
        let current = app.get_webview_window("main").and_then(|w| w.url().ok());
        let trusted = super::trusted_server_origins(app);
        if let Some(action) = crate::nav_fail::haven_nav_action_for(url, current.as_ref(), &trusted) {
            handle_error_nav(app, &action);
        }
        return false;
    }
    if crate::nav_fail::is_desktop_asset_url(url) {
        clear_sign_in();
        return true;
    }
    let state = app.state::<AppState>();
    let active = state.active_server_url.lock().clone();
    let primary = state.primary_server_url.lock().clone();
    // Servers the user has visited (serverHistory) count too, so a redirect
    // on the way into one of them never bounces to the system browser.
    let history: Vec<String> = state::get_value(app, "serverHistory")
        .ok()
        .and_then(|v| v.as_array().cloned())
        .unwrap_or_default()
        .iter()
        .filter_map(|h| h.get("url").and_then(|u| u.as_str()).map(String::from))
        .collect();
    if active.as_deref().map(|a| same_origin(url, a)).unwrap_or(false)
        || primary.as_deref().map(|p| same_origin(url, p)).unwrap_or(false)
        || history.iter().any(|k| same_origin(url, k))
    {
        if url.path().starts_with("/api/auth/oidc/start") {
            begin_sign_in(Instant::now());
        } else {
            clear_sign_in();
        }
        let _ = cfg!(not(target_os = "linux")).then(|| *state.nav_inflight.lock() = Some(std::time::Instant::now()));
        return true;
    }
    if EMBED_ORIGINS.iter().any(|e| same_origin(url, e))
        || is_cloudflare_embed(url)
        || check_sign_in_navigation(&mut SIGN_IN.lock(), url, Instant::now())
    {
        return true;
    }
    let redirect = state.nav_inflight.lock().map(|t| t.elapsed() < std::time::Duration::from_secs(30)).unwrap_or(false) && matches!(url.scheme(), "http" | "https");
    if redirect && active.as_deref().and_then(|a| Url::parse(a).ok()).map(|a| a.host_str() == url.host_str()).unwrap_or(false) {
        return true;
    }
    if redirect {
        *state.nav_inflight.lock() = None;
        let (app, target) = (app.clone(), url.clone());
        std::thread::spawn(move || crate::nav_fail::redirected(&app, &target));
        return false;
    }
    if url.scheme() == "http" || url.scheme() == "https" {
        let _ = tauri_plugin_opener::open_url(url.as_str(), None::<&str>);
    }
    false
}

#[tauri::command]
pub fn get_inject_script() -> String {
    INJECT_SCRIPT.to_string()
}

fn mark_connected(app: &AppHandle, url: &str) {
    let mut current = crate::server_list::read(app);
    let before = current.clone();
    crate::server_list::mark_connected(&mut current, url, crate::server_list::now_ms());
    crate::server_list::save(app, &current, &before);
}
pub fn open_app_window(app: &AppHandle, server_url: &str) -> Result<(), String> {
    clear_sign_in();
    let asked = state::normalize_server_url(server_url)
        .ok_or_else(|| "invalid server URL".to_string())?;
    let normalized = state::normalize_server_url(&crate::nav_fail::https_upgrade(&asked)).unwrap_or(asked.clone());
    let mut prefs = state::get_user_prefs(app).unwrap_or_default();
    let remembered = prefs.get("serverUrl").and_then(|v| v.as_str()).and_then(state::normalize_server_url);
    if normalized != asked && remembered.as_deref() == Some(asked.as_str()) {
        let _ = prefs.as_object_mut().map(|o| o.insert("serverUrl".into(), json!(normalized)));
        let _ = state::set_value(app, "userPrefs", prefs);
    }
    let app_url = state::build_server_app_url(&normalized);
    let parsed: Url = app_url.parse().map_err(|e: url::ParseError| e.to_string())?;

    {
        let state = app.state::<AppState>();
        *state.active_server_url.lock() = Some(normalized.clone());
        if state.primary_server_url.lock().is_none() {
            *state.primary_server_url.lock() = Some(normalized.clone());
        }
        crate::audio::set_emitter(app.clone());
        *state.audio_emitter.lock() = Some(app.clone());
    }

    mark_connected(app, &normalized);
    if !crate::nav_fail::server_tcp_reachable(&normalized) {
        show_or_create_connection_error(app, &normalized)?;
        hide_welcome(app);
        let _ = app.emit("nav:app-opened", &normalized);
        return Ok(());
    }

    show_or_create_server(app, parsed)?;
    hide_welcome(app);

    let _ = app.emit("nav:app-opened", &normalized);
    Ok(())
}

fn show_or_create_connection_error(app: &AppHandle, server_url: &str) -> Result<(), String> {
    let problem = crate::nav_fail::offline_problem();
    if app.get_webview_window("main").is_none() {
        *app.state::<AppState>().net_problem.lock() = Some(problem.clone());
        create_main_window(app, WebviewUrl::App("connection-error.html".into()))?;
        crate::nav_fail::watch_back(app, server_url);
    } else {
        crate::nav_fail::show_problem(app, server_url, problem);
    }
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.show();
        let _ = main.set_focus();
    }
    Ok(())
}

fn show_or_create_server(app: &AppHandle, parsed: Url) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("main") {
        let _ = existing.navigate(parsed);
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }
    create_main_window(app, WebviewUrl::External(parsed))?;
    Ok(())
}

fn create_main_window(app: &AppHandle, initial: WebviewUrl) -> Result<(), String> {
    let bounds = state::get_value(app, "windowBounds")?;
    let width = bounds.get("width").and_then(|v| v.as_u64()).unwrap_or(1200) as f64;
    let height = bounds.get("height").and_then(|v| v.as_u64()).unwrap_or(800) as f64;

    // Respect screen dimensions so the window does not overflow below taskbars / docks on launch.
    let (max_w, max_h) = if let Ok(Some(monitor)) = app.primary_monitor() {
        let scale = monitor.scale_factor();
        let size = monitor.size();
        let screen_w = size.width as f64 / scale;
        let screen_h = size.height as f64 / scale;
        // Leave room for taskbar/dock, titlebar, and margins (at least 90px vertically, 60px horizontally).
        (
            (screen_w * 0.95).min(screen_w - 60.0).max(640.0),
            (screen_h * 0.88).min(screen_h - 90.0).max(480.0),
        )
    } else {
        (1200.0, 720.0)
    };
    let min_w = 720.0_f64.min(max_w);
    let min_h = 480.0_f64.min(max_h);
    let width = width.min(max_w).max(min_w);
    let height = height.min(max_h).max(min_h);

    let guard = app.clone();
    let load_guard = app.clone();
    let popup_app = app.clone();
    let download_app = app.clone();
    let builder = WebviewWindowBuilder::new(app, "main", initial)
        .title("Haven")
        .inner_size(width, height)
        .min_inner_size(min_w, min_h)
        .center()
        .disable_drag_drop_handler()
        .initialization_script(INJECT_SCRIPT)
        .on_navigation(move |url| {
            let allowed = allow_navigation(&guard, url);
            // The first load starts before cert_trust can watch
            // NavigationStarting, so it learns the main page from here.
            #[cfg(windows)]
            let _ = allowed.then(|| crate::cert_trust::navigating("main", url.as_str()));
            allowed
        })
        .on_page_load(move |_window, payload| {
            crate::nav_fail::on_page_load(&load_guard, &payload);
            let _ = (payload.event() == tauri::webview::PageLoadEvent::Started).then(|| { super::set_media_keys(&load_guard, Some(false)); super::activity_unwatch(&load_guard) });
        })
        .on_new_window(move |url, _| open_popup(&popup_app, url))
        .theme(Some(tauri::Theme::Dark))
        .background_color(tauri::webview::Color(13, 13, 26, 255))
        .focused(true);
    #[cfg(windows)]
    let builder = builder.additional_browser_args(BROWSER_ARGS);
    #[cfg(target_os = "macos")]
    let builder = builder.user_agent(MACOS_SAFARI_UA);
    #[cfg(target_os = "linux")]
    let builder = builder.on_download(move |_, event| on_download(&download_app, event));
    #[cfg(not(target_os = "linux"))]
    let _ = download_app;
    let main = builder.build().map_err(|e| e.to_string())?;
    let _ = main.center();
    attach_cert_trust(&main);
    allow_media_permissions(&main);
    crate::nav_fail::attach_fail_watch(&main, app.clone());
    let (bg, fg) = crate::theme_icon::stored(app);
    crate::theme_icon::apply(app, bg, fg);
    Ok(())
}

#[cfg(target_os = "linux")]
fn on_download(app: &AppHandle, event: tauri::webview::DownloadEvent<'_>) -> bool {
    use tauri_plugin_notification::NotificationExt;
    if let tauri::webview::DownloadEvent::Finished { path, success, .. } = event {
        let body = path.map(|p| p.to_string_lossy().into_owned()).unwrap_or_default();
        let _ = app.notification().builder().title(state::t(app, if success { "download.saved" } else { "download.failed" })).body(body).show();
    }
    true
}
#[cfg(target_os = "linux")]
fn media_permission_granted(app: &AppHandle, origin: &str, key: &str) -> bool {
    let Ok(val) = state::get_value(app, "mediaPermissions") else {
        return false;
    };
    let Some(perms) = val.get(origin).and_then(|v| v.as_object()) else {
        return false;
    };
    let has = |k: &str| perms.get(k).and_then(|v| v.as_bool()).unwrap_or(false);
    if has(key) {
        return true;
    }
    match key {
        "media:audio" | "media:video" => has("media:av"),
        "device-info" => has("media:av") || has("media:audio") || has("media:video"),
        _ => false,
    }
}
#[cfg(target_os = "linux")]
fn remember_media_permission(app: &AppHandle, origin: &str, key: &str) {
    let mut root = state::get_value(app, "mediaPermissions")
        .ok()
        .and_then(|v| v.as_object().cloned())
        .unwrap_or_default();
    let mut entry = root
        .get(origin)
        .and_then(|v| v.as_object().cloned())
        .unwrap_or_default();
    entry.insert(key.to_string(), json!(true));
    root.insert(origin.to_string(), serde_json::Value::Object(entry));
    let _ = state::set_value(app, "mediaPermissions", serde_json::Value::Object(root));
}
fn allow_media_permissions(window: &tauri::WebviewWindow) {
    #[cfg(target_os = "linux")]
    {
        let app = window.app_handle().clone();
        let _ = window.with_webview(move |w| {
            use gtk::prelude::*;
            use std::cell::Cell;
            use std::rc::Rc;
            use webkit2gtk::{
                DeviceInfoPermissionRequest, NotificationPermissionRequest, PermissionRequestExt,
                UserMediaPermissionRequest, UserMediaPermissionRequestExt, WebViewExt,
            };
            w.inner().connect_permission_request(move |view, request| {
                let origin = view
                    .uri()
                    .and_then(|u| Url::parse(u.as_str()).ok())
                    .filter(|u| matches!(u.scheme(), "http" | "https"))
                    .map(|u| u.origin().ascii_serialization());
                let Some(origin) = origin.filter(|o| super::trusted_server_origins(&app).iter().any(|t| t == o)) else {
                    request.deny();
                    return true;
                };
                let (perm_key, prompt_label) = if let Some(um) = request.downcast_ref::<UserMediaPermissionRequest>() {
                    match (um.is_for_audio_device(), um.is_for_video_device()) {
                        (true, true) => ("media:av", "microphone and camera"),
                        (true, false) => ("media:audio", "microphone"),
                        (false, true) => ("media:video", "camera"),
                        (false, false) => {
                            request.deny();
                            return true;
                        }
                    }
                } else if request.is::<DeviceInfoPermissionRequest>() {
                    ("device-info", "audio and video device list")
                } else if request.is::<NotificationPermissionRequest>() {
                    ("notifications", "desktop notifications")
                } else {
                    request.deny();
                    return true;
                };
                if media_permission_granted(&app, &origin, perm_key) {
                    request.allow();
                    return true;
                }
                let parent = view.toplevel().and_then(|t| t.downcast::<gtk::Window>().ok());
                let msg = format!("Allow {origin} to access your {prompt_label}?");
                let md = gtk::MessageDialog::new(
                    parent.as_ref(),
                    gtk::DialogFlags::MODAL | gtk::DialogFlags::DESTROY_WITH_PARENT,
                    gtk::MessageType::Question,
                    gtk::ButtonsType::None,
                    &msg,
                );
                md.set_title("Haven");
                md.add_button("Deny", gtk::ResponseType::Cancel);
                md.add_button("Allow", gtk::ResponseType::Accept);
                md.set_default_response(gtk::ResponseType::Cancel);
                let answered = Rc::new(Cell::new(false));
                let a1 = answered.clone();
                let req1 = request.clone();
                let app1 = app.clone();
                let origin1 = origin.clone();
                let key1 = perm_key.to_string();
                md.connect_response(move |d, resp| {
                    if !a1.replace(true) {
                        if resp == gtk::ResponseType::Accept {
                            remember_media_permission(&app1, &origin1, &key1);
                            req1.allow();
                        } else {
                            req1.deny();
                        }
                    }
                    unsafe { d.destroy() };
                });
                let a2 = answered.clone();
                let req2 = request.clone();
                md.connect_destroy(move |_| {
                    if !a2.replace(true) {
                        req2.deny();
                    }
                });
                md.show_all();
                true
            });
        });
    }
    #[cfg(not(target_os = "linux"))]
    let _ = window;
}
fn open_popup(app: &AppHandle, url: Url) -> NewWindowResponse<tauri::Wry> {
    static SEQ: AtomicU32 = AtomicU32::new(0);
    if !matches!(url.scheme(), "http" | "https") {
        return NewWindowResponse::Deny;
    }
    let label = format!("popup-{}", SEQ.fetch_add(1, Ordering::Relaxed));
    let builder = WebviewWindowBuilder::new(app, &label, WebviewUrl::External(url))
        .title("Haven")
        .inner_size(820.0, 760.0)
        .center()
        .focused(true)
        .theme(Some(tauri::Theme::Dark))
        .background_color(tauri::webview::Color(13, 13, 26, 255))
        .initialization_script(POPUP_CLOSE_SCRIPT)
        .on_document_title_changed(|w, title| {
            let _ = if title == POPUP_CLOSE_TITLE { w.destroy() } else { w.set_title(if title.is_empty() { "Haven" } else { &title }) };
        });
    #[cfg(windows)]
    let builder = builder.additional_browser_args(BROWSER_ARGS);
    #[cfg(target_os = "macos")]
    let builder = builder.user_agent(MACOS_SAFARI_UA);
    let _ = builder.build().map(|w| attach_cert_trust(&w));
    NewWindowResponse::Deny
}
fn handle_error_nav(app: &AppHandle, action: &str) {
    let app = app.clone();
    let action = action.to_string();
    // Finish cancelling the click navigation before we show/close windows.
    // Retry and "back to my server" probe the server over TCP first, so they
    // stay on this worker thread instead of blocking the GTK main thread.
    std::thread::spawn(move || match action.as_str() {
        "welcome" => {
            let on_main = app.clone();
            let _ = app.run_on_main_thread(move || {
                let _ = go_back_to_welcome(&on_main);
            });
        }
        "retry" => {
            let url = app.state::<AppState>().active_server_url.lock().clone();
            if let Some(url) = url {
                let _ = open_app_window(&app, &url);
            }
        }
        "server" => {
            if let Some(url) = crate::nav_fail::other_server_url(&app) {
                let _ = switch_server(&app, &url);
            }
        }
        "signin" => {
            if let Some(href) = crate::nav_fail::sign_in_href(&app) {
                if let Ok(parsed) = super::settings::validate_external_url(&href) {
                    let _ = tauri_plugin_opener::open_url(parsed.as_str(), None::<&str>);
                }
            }
        }
        _ => {}
    });
}

fn hide_welcome(app: &AppHandle) {
    if let Some(welcome) = app.get_webview_window("welcome") {
        let _ = welcome.hide();
    }
}

fn create_welcome_window(app: &AppHandle) -> Result<(), String> {
    let builder = WebviewWindowBuilder::new(app, "welcome", WebviewUrl::App("index.html".into()))
        .title("Haven")
        .inner_size(720.0, 560.0)
        .min_inner_size(620.0, 480.0)
        .resizable(false)
        .decorations(false)
        .disable_drag_drop_handler()
        .center()
        .visible(true)
        .background_color(tauri::webview::Color(13, 13, 26, 255));
    #[cfg(windows)]
    let builder = builder.additional_browser_args(BROWSER_ARGS);
    let welcome = builder.build().map_err(|e| e.to_string())?;
    attach_cert_trust(&welcome);
    let _ = welcome.set_focus();
    Ok(())
}

fn show_welcome(app: &AppHandle) -> Result<(), String> {
    if let Some(w) = app.get_webview_window("welcome") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
        return Ok(());
    }
    create_welcome_window(app)
}

fn go_back_to_welcome(app: &AppHandle) -> Result<(), String> {
    clear_sign_in();
    let state = app.state::<AppState>();
    *state.active_server_url.lock() = None;
    show_welcome(app)?;
    if let Some(main) = app.get_webview_window("main") {
        *state.returning_to_welcome.lock() = true;
        let _ = main.close();
    }
    Ok(())
}

// The nav commands are async so Tauri runs them off the GTK main thread:
// each one probes the server over TCP first (up to 1.5 s per address), and a
// sync command would freeze the whole window for that long.
#[tauri::command]
pub async fn nav_open_app(app: AppHandle, webview: tauri::Webview, server_url: String) -> Result<(), String> {
    match super::sender(&app, &webview) { Some(super::Sender::Local) => open_app_window(&app, &server_url), _ => Err("not allowed".into()) }
}
async fn page_may_open(app: &AppHandle, webview: &tauri::Webview, server_url: &str, action: &Option<serde_json::Value>) -> bool {
    let lower = server_url.trim().to_ascii_lowercase();
    let r = crate::server_list::Request { kind: "open".into(), url: server_url.to_string(), ..Default::default() };
    (lower.starts_with("http://") || lower.starts_with("https://")) && super::request_change(app, webview, r, action).await.0
}

#[tauri::command]
pub fn nav_back_to_welcome(app: AppHandle, webview: tauri::Webview, _state: State<AppState>) -> Result<(), String> {
    if !super::is_trusted_caller(&app, &webview) {
        return Err("not allowed".into());
    }
    go_back_to_welcome(&app)
}

#[tauri::command]
pub async fn nav_switch_server(app: AppHandle, webview: tauri::Webview, server_url: String, action: Option<serde_json::Value>) -> Result<(), String> {
    if !page_may_open(&app, &webview, &server_url, &action).await { return Ok(()) }
    switch_server(&app, &server_url)
}

fn switch_server(app: &AppHandle, server_url: &str) -> Result<(), String> {
    clear_sign_in();
    let normalized = state::normalize_server_url(server_url)
        .ok_or_else(|| "invalid server URL".to_string())?;
    *app.state::<AppState>().active_server_url.lock() = Some(normalized.clone());
    mark_connected(app, &normalized);
    if !crate::nav_fail::server_tcp_reachable(&normalized) {
        show_or_create_connection_error(app, &normalized)?;
        return Ok(());
    }
    let app_url = state::build_server_app_url(&normalized);
    let parsed: Url = app_url.parse().map_err(|e: url::ParseError| e.to_string())?;
    show_or_create_server(app, parsed)
}

#[tauri::command]
pub async fn nav_change_primary_server(app: AppHandle, webview: tauri::Webview, server_url: String, action: Option<serde_json::Value>) -> Result<(), String> {
    if !page_may_open(&app, &webview, &server_url, &action).await { return Ok(()) }
    let normalized = state::normalize_server_url(&server_url)
        .ok_or_else(|| "invalid server URL".to_string())?;
    {
        let state = app.state::<AppState>();
        *state.primary_server_url.lock() = Some(normalized.clone());
        *state.active_server_url.lock() = Some(normalized.clone());
        state.server_badges.lock().clear();
        state.known_server_urls.lock().clear();
    }

    let mut prefs = state::get_user_prefs(&app)?;
    if let Some(obj) = prefs.as_object_mut() {
        obj.insert("serverUrl".into(), json!(normalized));
        obj.insert("mode".into(), json!("join"));
    }
    state::set_value(&app, "userPrefs", prefs)?;
    open_app_window(&app, &normalized)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cloudflare_challenge_hosts_allowed() {
        assert!(is_cloudflare_embed(&Url::parse("https://challenges.cloudflare.com/cdn-cgi/challenge-platform/h/b").unwrap()));
        assert!(is_cloudflare_embed(&Url::parse("https://turnstile.cloudflare.com/v0/api.js").unwrap()));
        assert!(is_cloudflare_embed(&Url::parse("https://static.cloudflareinsights.com/beacon.min.js").unwrap()));
        assert!(!is_cloudflare_embed(&Url::parse("http://challenges.cloudflare.com/").unwrap()));
        assert!(!is_cloudflare_embed(&Url::parse("https://evilcloudflare.com/").unwrap()));
    }
    #[test]
    fn sign_in_window_pins_provider_and_expires() {
        let t0 = Instant::now();
        let mut st = Some(SignInState {
            started: t0,
            until: t0 + SIGN_IN_WINDOW,
            provider_origin: None,
        });
        let idp_login = Url::parse("https://idp.example.com/authorize").unwrap();
        let idp_mfa = Url::parse("https://idp.example.com/mfa").unwrap();
        let other = Url::parse("https://evil.example.net/phish").unwrap();
        let file_url = Url::parse("file:///etc/passwd").unwrap();
        assert!(!check_sign_in_navigation(&mut st, &file_url, t0 + Duration::from_secs(1)));
        assert!(check_sign_in_navigation(&mut st, &idp_login, t0 + Duration::from_secs(2)));
        assert!(check_sign_in_navigation(&mut st, &idp_mfa, t0 + Duration::from_secs(50)));
        assert!(!check_sign_in_navigation(&mut st, &other, t0 + Duration::from_secs(55)));
        assert!(!check_sign_in_navigation(&mut st, &idp_mfa, t0 + Duration::from_secs(301)));
        assert!(st.is_none());
        let mut stale = Some(SignInState {
            started: t0,
            until: t0 + SIGN_IN_WINDOW,
            provider_origin: None,
        });
        assert!(!check_sign_in_navigation(&mut stale, &idp_login, t0 + Duration::from_secs(35)));
        assert!(stale.is_none());
    }
}
