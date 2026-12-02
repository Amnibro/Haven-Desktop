const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, '..', 'src-tauri', p), 'utf8');
test('notification attention is gated by flashTaskbar and explicitly cleared when disabled', () => {
  const s = read('src/commands/notify.rs');
  assert.match(s, /let flash = state::get_value\(&app, "flashTaskbar"\).*!= Some\(false\)/);
  assert.match(s, /if flash \{[\s\S]*request_user_attention\(Some\(tauri::UserAttentionType::Informational\)\)[\s\S]*\} else \{[\s\S]*request_user_attention\(None\)/);
  assert.match(s, /\(!flash\)\.then\(\|\| n\.hint\(notify_rust::Hint::Urgency\(notify_rust::Urgency::Low\)\)\)/);
});
test('turning taskbar flash off cancels attention', () => {
  const s = read('src/commands/desktop.rs').split('pub fn desktop_set_flash_taskbar')[1].split('#[tauri::command]')[0];
  assert.match(s, /set_value\(&app, "flashTaskbar", json!\(enabled\)\)/);
  assert.match(s, /if !enabled[\s\S]*request_user_attention\(None\)/);
  assert.doesNotMatch(s, /request_user_attention\(Some/);
});
test('all positive attention requests in the Tauri source are in the guarded notify command', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const hits = walk(path.join(__dirname, '..', 'src-tauri', 'src')).filter(p => p.endsWith('.rs') && /request_user_attention\(Some/.test(fs.readFileSync(p, 'utf8')));
  assert.deepEqual(hits.map(p => path.relative(path.join(__dirname, '..', 'src-tauri', 'src'), p)), ['commands/notify.rs']);
});
test('app-bridge skips iframes so Cloudflare Turnstile verification is untouched', () => {
  const s = read('inject/app-bridge.js');
  assert.match(s.slice(0, 300), /if\s*\(window\.top\s*!==\s*window\)\s*return;/);
});
test('macOS windows set Safari user agent and Cloudflare subdomains are allowed', () => {
  const s = read('src/commands/nav.rs');
  assert.match(s, /MACOS_SAFARI_UA.*Safari\/605\.1\.15/);
  assert.equal((s.match(/\.user_agent\(MACOS_SAFARI_UA\)/g) || []).length, 2);
  assert.match(s, /is_cloudflare_embed\(url\)/);
});
