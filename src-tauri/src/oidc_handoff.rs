use crate::state::AppState;
use serde::Deserialize;
use std::time::Duration;
use tauri::{AppHandle, Manager};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use url::Url;
#[derive(Deserialize)]
struct CallbackBody {
    nonce: String,
    handoff: String,
}
fn ct_eq(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}
fn random_hex() -> Result<String, String> {
    let mut buf = [0u8; 32];
    getrandom::getrandom(&mut buf).map_err(|e| format!("CSPRNG error: {e}"))?;
    Ok(buf.iter().map(|b| format!("{b:02x}")).collect())
}
pub fn build_start_url(origin: &str, port: u16, nonce: &str) -> String {
    format!("{}/api/auth/oidc/start?desktop_port={port}&desktop_nonce={nonce}", origin.trim_end_matches('/'))
}
pub fn verify_origin(header_origin: Option<&str>, expected_origin: &str) -> bool {
    header_origin.and_then(|h| Url::parse(h).ok()).zip(Url::parse(expected_origin).ok()).map(|(a, b)| a.origin() == b.origin()).unwrap_or(false)
}
pub fn handoff_script(handoff: &str, expected_origin: &str) -> Result<String, String> {
    let encoded = serde_json::to_string(handoff).map_err(|e| e.to_string())?.replace('<', "\\u003c").replace('\u{2028}', "\\u2028").replace('\u{2029}', "\\u2029");
    let expected = serde_json::to_string(expected_origin).map_err(|e| e.to_string())?.replace('<', "\\u003c").replace('\u{2028}', "\\u2028").replace('\u{2029}', "\\u2029");
    Ok(format!("if(location.origin!=={expected})return;try{{sessionStorage.setItem('haven_oidc_handoff',{encoded});}}catch(e){{}}location.replace('/?oidc=1');"))
}
async fn read_http(stream: &mut TcpStream) -> Option<(String, String, Option<String>, String)> {
    let mut buf = Vec::with_capacity(4096);
    let mut tmp = [0u8; 2048];
    let head_end = loop {
        let n = tokio::time::timeout(Duration::from_secs(7), stream.read(&mut tmp)).await.ok()?.ok()?;
        if n == 0 { return None; }
        buf.extend_from_slice(&tmp[..n]);
        if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") { break pos; }
        if buf.len() > 16384 { return None; }
    };
    let head = String::from_utf8_lossy(&buf[..head_end]).into_owned();
    let mut lines = head.split("\r\n");
    let req_line = lines.next()?;
    let mut parts = req_line.split_whitespace();
    let method = parts.next()?.to_string();
    let path = parts.next()?.to_string();
    let (mut origin, mut content_len) = (None, 0usize);
    for l in lines {
        if let Some((k, v)) = l.split_once(':') {
            let kl = k.trim().to_ascii_lowercase();
            let vt = v.trim();
            if kl == "origin" { origin = Some(vt.to_string()); }
            if kl == "content-length" { content_len = vt.parse().unwrap_or(0).min(65536); }
        }
    }
    let body_start = head_end + 4;
    while buf.len() < body_start + content_len {
        let n = tokio::time::timeout(Duration::from_secs(7), stream.read(&mut tmp)).await.ok()?.ok()?;
        if n == 0 { break; }
        buf.extend_from_slice(&tmp[..n]);
    }
    let body = String::from_utf8_lossy(&buf[body_start..(body_start + content_len).min(buf.len())]).into_owned();
    Some((method, path, origin, body))
}
async fn reply(stream: &mut TcpStream, status: &str, origin: &str, body: &str) {
    let resp = format!("HTTP/1.1 {status}\r\nAccess-Control-Allow-Origin: {origin}\r\nAccess-Control-Allow-Methods: POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len());
    let _ = stream.write_all(resp.as_bytes()).await;
}
#[tauri::command]
pub async fn oidc_start_browser(app: AppHandle, webview: tauri::Webview, server_url: String) -> Result<bool, String> {
    if !crate::commands::is_trusted_caller(&app, &webview) { return Err("not allowed".into()); }
    let active = app.state::<AppState>().active_server_url.lock().clone().ok_or("no active server")?;
    let parsed = Url::parse(&server_url).map_err(|e| e.to_string())?;
    let active_parsed = Url::parse(&active).map_err(|e| e.to_string())?;
    if !matches!(parsed.scheme(), "http" | "https") || parsed.origin() != active_parsed.origin() { return Err("origin mismatch".into()); }
    let origin = parsed.origin().ascii_serialization();
    let listener = TcpListener::bind("127.0.0.1:0").await.map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let nonce = random_hex()?;
    let start_url = build_start_url(&origin, port, &nonce);
    tauri_plugin_opener::open_url(&start_url, None::<&str>).map_err(|e| e.to_string())?;
    tauri::async_runtime::spawn(async move {
        let deadline = tokio::time::Instant::now() + Duration::from_secs(300);
        while tokio::time::Instant::now() < deadline {
            let Ok(Ok((mut stream, _))) = tokio::time::timeout_at(deadline, listener.accept()).await else { break };
            let Some((method, path, req_origin, body)) = read_http(&mut stream).await else { continue };
            if path != "/oidc-callback" { reply(&mut stream, "404 Not Found", &origin, "{}").await; continue; }
            if !verify_origin(req_origin.as_deref(), &origin) { reply(&mut stream, "403 Forbidden", &origin, "{}").await; continue; }
            if method == "OPTIONS" { reply(&mut stream, "204 No Content", &origin, "").await; continue; }
            if method != "POST" { reply(&mut stream, "405 Method Not Allowed", &origin, "{}").await; continue; }
            let Ok(parsed_body) = serde_json::from_str::<CallbackBody>(&body) else { reply(&mut stream, "400 Bad Request", &origin, "{}").await; continue };
            if !ct_eq(&parsed_body.nonce, &nonce) || parsed_body.handoff.is_empty() { reply(&mut stream, "403 Forbidden", &origin, "{}").await; continue; }
            let active_now = app.state::<AppState>().active_server_url.lock().clone();
            if !verify_origin(active_now.as_deref(), &origin) { reply(&mut stream, "409 Conflict", &origin, "{}").await; break; }
            let Ok(script) = handoff_script(&parsed_body.handoff, &origin) else { reply(&mut stream, "500 Internal Server Error", &origin, "{}").await; break };
            let eval_app = app.clone();
            let eval_origin = origin.clone();
            let main_matches = app.get_webview_window("main")
                .and_then(|m| m.url().ok())
                .is_some_and(|u| verify_origin(Some(u.as_str()), &origin));
            if !main_matches { reply(&mut stream, "409 Conflict", &origin, "{}").await; break; }
            reply(&mut stream, "200 OK", &origin, "{\"ok\":true}").await;
            let _ = app.run_on_main_thread(move || {
                if let Some(main) = eval_app.get_webview_window("main") {
                    if main.url().ok().is_some_and(|u| verify_origin(Some(u.as_str()), &eval_origin)) {
                        let _ = main.eval(&format!("(()=>{{{script}}})()"));
                        let _ = main.show();
                        let _ = main.unminimize();
                        let _ = main.set_focus();
                    }
                }
            });
            break;
        }
    });
    Ok(true)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn origin_and_nonce_checks() {
        assert!(verify_origin(Some("https://chat.example.com"), "https://chat.example.com"));
        assert!(!verify_origin(Some("https://evil.example.com"), "https://chat.example.com"));
        assert!(!verify_origin(None, "https://chat.example.com"));
        assert!(ct_eq("abc123", "abc123"));
        assert!(!ct_eq("abc123", "abc124"));
        assert!(!ct_eq("abc", "abcd"));
        let a = random_hex().unwrap();
        let b = random_hex().unwrap();
        assert_eq!(a.len(), 64);
        assert_ne!(a, b);
    }
    #[test]
    fn start_url_and_script_escape() {
        assert_eq!(build_start_url("https://chat.example.com/", 41234, "deadbeef"), "https://chat.example.com/api/auth/oidc/start?desktop_port=41234&desktop_nonce=deadbeef");
        let s = handoff_script("{\"token\":\"a</script>b\"}", "https://chat.example.com").unwrap();
        assert!(!s.contains("</script>"));
        assert!(s.contains("\\u003c/script>"));
        assert!(s.contains("location.origin!==\"https://chat.example.com\""));
        assert!(s.contains("location.replace('/?oidc=1')"));
    }
}
