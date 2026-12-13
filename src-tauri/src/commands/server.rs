use crate::state::{self, AppState};
use serde_json::json;
use std::sync::mpsc;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
pub fn server_detect(app: AppHandle, state: State<AppState>) -> Result<serde_json::Value, String> {
    let saved = state::get_user_prefs(&app)?
        .get("serverPath")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string());
    let mgr = state.server.lock();
    let result = mgr.detect_server(saved.as_deref());
    Ok(serde_json::to_value(result).unwrap_or(json!({ "found": false })))
}

/// Async so the up-to-15 s wait for the server to come up runs off the GTK
/// main thread; as a sync command it froze the window and the log stream.
#[tauri::command]
pub async fn server_start(app: AppHandle, dir: String) -> Result<serde_json::Value, String> {
    let (tx, rx) = mpsc::channel::<String>();
    app.state::<AppState>().server.lock().set_log_sender(tx);

    let handle = app.clone();
    std::thread::spawn(move || {
        while let Ok(msg) = rx.recv() {
            let _ = handle.emit("server:log", msg);
        }
    });

    let worker = app.clone();
    let start_dir = dir.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        worker
            .state::<AppState>()
            .server
            .lock()
            .start_server(&start_dir)
    })
    .await
    .map_err(|e| e.to_string())?;
    if result.success {
        let mut prefs = state::get_user_prefs(&app)?;
        if let Some(obj) = prefs.as_object_mut() {
            obj.insert("serverPath".into(), json!(dir));
        }
        state::set_value(&app, "userPrefs", prefs)?;
    }
    Ok(serde_json::to_value(result).unwrap_or(json!({ "success": false })))
}

#[tauri::command]
pub fn server_stop(state: State<AppState>) -> Result<serde_json::Value, String> {
    let mut mgr = state.server.lock();
    Ok(serde_json::to_value(mgr.stop_server()).unwrap_or(json!({})))
}

#[tauri::command]
pub fn server_status(state: State<AppState>) -> Result<serde_json::Value, String> {
    let mgr = state.server.lock();
    Ok(serde_json::to_value(mgr.status()).unwrap_or(json!({})))
}

/// Async so the folder picker runs off the main thread (see dialogs.rs).
#[tauri::command]
pub async fn server_browse(app: AppHandle) -> Result<Option<String>, String> {
    let title = state::t(&app, "dialog.selectServerDirectory");
    let folder = tauri::async_runtime::spawn_blocking(move || {
        app.dialog().file().set_title(title).blocking_pick_folder()
    })
    .await
    .map_err(|e| e.to_string())?;
    Ok(folder.map(|p| p.to_string()))
}

#[derive(serde::Serialize, serde::Deserialize, Debug, Clone)]
pub struct HealthCheckResult {
    pub reachable: bool,
    pub url: String,
}

#[tauri::command]
pub async fn server_check_health(app: AppHandle, webview: tauri::Webview, server_url: String) -> Result<HealthCheckResult, String> {
    if !super::is_trusted_caller(&app, &webview) {
        return Err("not allowed".into());
    }
    let target = server_url.trim().to_string();
    tauri::async_runtime::spawn_blocking(move || {
        let lower = target.to_ascii_lowercase();
        let normalized = if lower.starts_with("http://") || lower.starts_with("https://") {
            target
        } else if !target.contains("://") && !target.is_empty() {
            format!("https://{target}")
        } else {
            return HealthCheckResult { reachable: false, url: target };
        };

        // Try the normalized URL first
        if crate::nav_fail::server_tcp_reachable_with_timeout(&normalized, 3500) {
            return HealthCheckResult {
                reachable: true,
                url: normalized,
            };
        }

        // If https:// failed, try http:// as fallback
        if normalized.starts_with("https://") {
            let http_target = normalized.replacen("https://", "http://", 1);
            if crate::nav_fail::server_tcp_reachable_with_timeout(&http_target, 3000) {
                return HealthCheckResult {
                    reachable: true,
                    url: http_target,
                };
            }
        } else if normalized.starts_with("http://") {
            let https_target = normalized.replacen("http://", "https://", 1);
            if crate::nav_fail::server_tcp_reachable_with_timeout(&https_target, 3000) {
                return HealthCheckResult {
                    reachable: true,
                    url: https_target,
                };
            }
        }

        HealthCheckResult {
            reachable: false,
            url: normalized,
        }
    })
    .await
    .map_err(|e| e.to_string())
}

