use crate::state;
use serde_json::Value;
use tauri::AppHandle;

const ALLOWED: &[&str] = &[
    "userPrefs",
    "windowBounds",
    "audioInputDevice",
    "audioOutputDevice",
    "lastServer",
    "pushToTalk",
    "pushToTalkKey",
    "noiseGate",
    "noiseThreshold",
    "desktopShortcuts",
    "startOnLogin",
    "startHidden",
    "minimizeToTray",
    "flashTaskbar",
    "forceSDR",
    "disableGpuVsync",
    "unlimitFrameRate",
];

#[tauri::command]
pub fn settings_get(app: AppHandle, key: String) -> Result<Value, String> {
    state::get_value(&app, &key)
}

#[tauri::command]
pub fn settings_set(app: AppHandle, key: String, value: Value) -> Result<bool, String> {
    if !ALLOWED.contains(&key.as_str()) {
        return Ok(false);
    }
    state::set_value(&app, &key, value)?;
    Ok(true)
}

#[tauri::command]
pub fn app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

pub(crate) fn validate_external_url(raw: &str) -> Result<url::Url, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 4095 || trimmed.chars().any(|c| c.is_control()) {
        return Err("only http(s) URLs are allowed".into());
    }
    let parsed = url::Url::parse(trimmed).map_err(|_| "only http(s) URLs are allowed".to_string())?;
    if !matches!(parsed.scheme(), "http" | "https") || parsed.host_str().is_none_or(|h| h.is_empty()) {
        return Err("only http(s) URLs are allowed".into());
    }
    Ok(parsed)
}
#[tauri::command]
pub fn open_external(app: AppHandle, webview: tauri::Webview, url: String) -> Result<(), String> {
    if !super::is_trusted_caller(&app, &webview) {
        return Err("not allowed".into());
    }
    let parsed = validate_external_url(&url)?;
    tauri_plugin_opener::open_url(parsed.as_str(), None::<&str>).map_err(|e| e.to_string())?;
    Ok(())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn external_url_validation() {
        assert!(validate_external_url("https://haven-app.com/docs").is_ok());
        assert!(validate_external_url("http://example.com").is_ok());
        assert!(validate_external_url("file:///etc/passwd").is_err());
        assert!(validate_external_url("javascript:alert(1)").is_err());
        assert!(validate_external_url("https://example.com/\nfoo").is_err());
        assert!(validate_external_url("https://").is_err());
    }
}
