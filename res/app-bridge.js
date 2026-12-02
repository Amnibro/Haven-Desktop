// Haven Desktop — Tauri app-window initialization script
// Injected before page scripts (withGlobalTauri). Classic JS, not a module.
(function () {
  'use strict';

  async function invoke(cmd, args = {}) {
    const core = window.__TAURI__?.core;
    if (!core?.invoke) throw new Error('Tauri unavailable');
    return core.invoke(cmd, args);
  }
  const _initSnap = window.__HAVEN_INIT__ || null;
  try { delete window.__HAVEN_INIT__; } catch {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { invoke('nav_page_ready').catch(() => {}); }, { once: true });
  else invoke('nav_page_ready').catch(() => {});
  const userActedJustNow = (() => { try { const get = Object.getOwnPropertyDescriptor(UserActivation.prototype, 'isActive').get, act = navigator.userActivation, apply = Reflect.apply; return () => apply(get, act, []) === true; } catch { return () => false; } })();
  const listAction = (opts) => ({ user: !!(opts && typeof opts === 'object' && opts.user === true), fresh: userActedJustNow() });

  // ── Loading indicator overlay (eliminates theme & customization setup flicker) ──
  (function initLoadingOverlay() {
    try {
      const p = window.location.pathname || '';
      const h = window.location.host || '';
      if (p.includes('connection-error.html') || p.includes('splash.html') || h.includes('tauri.localhost')) {
        return;
      }
    } catch {
      return;
    }

    // Fast-path redirect for unauthenticated sessions accessing /app:
    // If we land on /app without a token, Haven's app.js will unconditionally
    // redirect to '/' via window.location.href = '/'. Doing it immediately here
    // avoids downloading/parsing 380 KB of app scripts and eliminates the
    // double-navigation flicker before reaching the login screen.
    try {
      const p = window.location.pathname || '';
      const isAppPath = p === '/app' || p.startsWith('/app/') || p.includes('app.html');
      const hasToken = !!localStorage.getItem('haven_token');
      if (isAppPath && !hasToken) {
        window.location.replace('/');
        return;
      }
    } catch {}

    const style = document.createElement('style');
    style.id = 'haven-desktop-loader-style';
    style.textContent = `
      html.haven-loading-active,
      html.haven-loading-active body {
        overflow: hidden !important;
      }
      #haven-desktop-loading-overlay {
        position: fixed !important;
        top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
        width: 100vw !important; height: 100vh !important;
        background: var(--hdl-bg, #0d0d1a) !important;
        z-index: 2147483647 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        color: var(--hdl-text, #e0e0e0) !important;
        user-select: none !important;
        pointer-events: all !important;
        opacity: 1 !important;
        visibility: visible !important;
        transition: opacity 0.28s cubic-bezier(0.4, 0, 0.2, 1), visibility 0.28s !important;
      }
      #haven-desktop-loading-overlay.hdl-fade-out {
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      .hdl-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        text-align: center;
        padding: 24px;
      }
      .hdl-hex {
        font-size: 54px;
        line-height: 1;
        color: var(--hdl-accent, #8b6ce7);
        animation: hdlPulse 1.6s ease-in-out infinite;
      }
      .hdl-title {
        font-size: 20px;
        font-weight: 700;
        letter-spacing: 0.02em;
        color: var(--hdl-text, #fff);
        margin: 0;
      }
      .hdl-spinner {
        width: 26px;
        height: 26px;
        border: 2.5px solid color-mix(in srgb, var(--hdl-accent, #8b6ce7) 22%, transparent);
        border-top-color: var(--hdl-accent, #8b6ce7);
        border-radius: 50%;
        animation: hdlSpin 0.75s linear infinite;
      }
      .hdl-status {
        font-size: 13px;
        color: var(--hdl-muted, #9a96b0);
        margin: 0;
        min-height: 18px;
        transition: color 0.2s ease;
      }
      .hdl-back-btn {
        margin-top: 10px;
        background: color-mix(in srgb, var(--hdl-bg, #0d0d1a) 88%, var(--hdl-accent, #8b6ce7));
        color: var(--hdl-text, #e0e0e0);
        border: 1px solid color-mix(in srgb, var(--hdl-bg, #0d0d1a) 74%, var(--hdl-accent, #8b6ce7));
        border-radius: 6px;
        padding: 8px 16px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .hdl-back-btn:hover {
        background: color-mix(in srgb, var(--hdl-bg, #0d0d1a) 74%, var(--hdl-accent, #8b6ce7));
        border-color: var(--hdl-accent, #6b4fdb);
        color: var(--hdl-text, #fff);
      }
      @keyframes hdlPulse {
        0%, 100% { opacity: 0.55; transform: scale(0.96); }
        50% { opacity: 1; transform: scale(1.04); }
      }
      @keyframes hdlSpin {
        to { transform: rotate(360deg); }
      }
    `;

    const overlay = document.createElement('div');
    overlay.id = 'haven-desktop-loading-overlay';
    try { const c = JSON.parse(localStorage.getItem('haven-desktop-colors') || '{}'); [['bg', c.bg], ['accent', c.accent], ['text', c.text], ['muted', c.muted]].forEach(([k, v]) => v && overlay.style.setProperty('--hdl-' + k, v)); } catch {}
    overlay.innerHTML = `
      <div class="hdl-container">
        <div class="hdl-hex" aria-hidden="true">⬡</div>
        <h1 class="hdl-title">Haven</h1>
        <div class="hdl-spinner" aria-label="Loading"></div>
        <p class="hdl-status" id="hdl-status-text">Loading Haven…</p>
        <button class="hdl-back-btn" id="hdl-back-btn" style="display:none">← Pick a Different Server</button>
      </div>
    `;

    function tryMount() {
      const root = document.documentElement || document.body;
      if (!root) return false;
      if (!document.getElementById('haven-desktop-loader-style')) {
        root.appendChild(style);
      }
      if (!document.getElementById('haven-desktop-loading-overlay')) {
        root.appendChild(overlay);
        root.classList.add('haven-loading-active');
        const btn = overlay.querySelector('#hdl-back-btn');
        if (btn) {
          btn.onclick = (e) => {
            e.stopPropagation();
            invoke('nav_back_to_welcome').catch(() => {});
          };
        }
      }
      return true;
    }

    if (!tryMount()) {
      const rootObserver = new MutationObserver(() => {
        if (tryMount()) {
          rootObserver.disconnect();
        }
      });
      rootObserver.observe(document, { childList: true });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', tryMount, { once: true });
    }
    window.addEventListener('load', tryMount, { once: true });

    // If server load is slow or hanging (>2.5s), show back button on the loader
    const slowTimer = setTimeout(() => {
      const statusEl = document.getElementById('hdl-status-text');
      const btn = document.getElementById('hdl-back-btn');
      if (statusEl) statusEl.textContent = 'Server is taking longer than usual to respond…';
      if (btn) btn.style.display = 'inline-block';
    }, 2500);

    let dismissed = false;
    let dismissing = false;
    const startTime = Date.now();

    function dismissLoader() {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(slowTimer);
      const root = document.documentElement;
      if (root) root.classList.remove('haven-loading-active');
      const el = document.getElementById('haven-desktop-loading-overlay');
      if (el) {
        el.classList.add('hdl-fade-out');
        setTimeout(() => {
          try { el.remove(); } catch {}
          try { style.remove(); } catch {}
        }, 300);
      }
    }

    function areThemeStylesheetsReady() {
      const sheets = document.querySelectorAll(
        'link[id^="haven-theme-"], link[id="haven-theme-file-early"], link[href*="/themes/"], link[id^="haven-plugin-style-"], link[data-theme-loading]'
      );
      for (const link of sheets) {
        if (link.getAttribute('data-theme-loading') === '1') return false;
        if (!link.sheet) return false;
        try {
          if (link.sheet.cssRules && link.sheet.cssRules.length === 0 && !link.sheet.href) {
            return false;
          }
        } catch {}
      }
      return true;
    }

    function isPluginLoaderReady() {
      if (document.documentElement.hasAttribute('data-haven-customizations-ready')) return true;
      const loader = window.HavenPluginLoader;
      if (!loader) return false;
      if (typeof loader.isReady === 'boolean') return loader.isReady;
      if (loader.loadedThemes && loader.loadedThemes.size > 0) return true;
      if (document.documentElement.hasAttribute('data-haven-safe-mode')) return true;
      return false;
    }

    function areSocketPrefsSettled() {
      const hasToken = !!(
        (window.app && window.app.token) ||
        (() => { try { return localStorage.getItem('token'); } catch { return null; } })()
      );
      if (!hasToken) return true;
      if (window.app) {
        if (window.app._userPrefs !== undefined) return true;
        if (window.app.socket && window.app.socket.disconnected && window.app.socket.active === false) {
          return true;
        }
      }
      return false;
    }

    function areFontsReady() {
      if (document.fonts && document.fonts.status === 'loading') return false;
      return true;
    }

    function isAuthPage() {
      return !!(
        document.querySelector('.auth-page') ||
        document.querySelector('.auth-container') ||
        document.querySelector('#login-form') ||
        document.querySelector('#register-form')
      );
    }

    function isAppPage() {
      return !!(
        document.getElementById('app') ||
        document.getElementById('app-body') ||
        document.querySelector('.sidebar') ||
        document.querySelector('.channel-list')
      );
    }

    function isAuthPageReady(elapsed) {
      if (document.readyState === 'loading') return false;

      // Check if i18n has translated the login submit button
      const submitBtn = document.querySelector('button[type="submit"]');
      if (submitBtn && submitBtn.textContent && submitBtn.textContent.includes('auth.login.')) {
        return false;
      }

      // Check if auth theme bar / version has loaded from /api/themes and /api/public-config
      const versionEl = document.getElementById('auth-version');
      const themeBar = document.getElementById('auth-theme-bar');
      const themeBarPopulated = !!(themeBar && themeBar.children && themeBar.children.length > 0);
      const versionLoaded = !!(versionEl && versionEl.textContent && versionEl.textContent.trim().length > 0);

      // Give auth.js up to 700ms to fetch /api/themes and /api/public-config
      if (!themeBarPopulated && !versionLoaded && elapsed < 700) {
        return false;
      }

      // Check if theme stylesheets are still downloading / loading
      if (!areThemeStylesheetsReady()) return false;

      // Check if fonts are ready
      if (!areFontsReady() && elapsed < 1200) return false;

      return true;
    }

    function isAppPageReady(elapsed) {
      if (document.readyState === 'loading') return false;

      // Check if theme is still pending
      if (document.documentElement.hasAttribute('data-haven-theme-pending')) return false;

      // Check theme stylesheets downloading/parsing
      if (!areThemeStylesheetsReady()) return false;

      // Check plugin/theme loader
      if (!isPluginLoaderReady() && elapsed < 2600) return false;

      // Check socket preferences
      if (!areSocketPrefsSettled() && elapsed < 2000) return false;

      // Check web fonts
      if (!areFontsReady() && elapsed < 1500) return false;

      return true;
    }

    function finishAndDismiss() {
      if (dismissed || dismissing) return;
      dismissing = true;
      const statusEl = document.getElementById('hdl-status-text');
      if (statusEl) statusEl.textContent = 'Ready';

      // Double requestAnimationFrame guarantees that style recalculation, layout reflow,
      // and paint to the GPU backbuffer have fully executed before revealing the window.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(dismissLoader, 70);
        });
      });
    }

    function checkReady() {
      if (dismissed || dismissing) return;
      const elapsed = Date.now() - startTime;

      if (isAuthPage()) {
        if (isAuthPageReady(elapsed)) {
          finishAndDismiss();
          return;
        }
      } else if (isAppPage()) {
        if (isAppPageReady(elapsed)) {
          finishAndDismiss();
          return;
        }
      }

      // Hard safety timeout: after 4.5s, always dismiss
      if (elapsed > 4500) {
        dismissLoader();
      }
    }

    const interval = setInterval(() => {
      checkReady();
      if (dismissed) clearInterval(interval);
    }, 35);

    // Listen for custom readiness events
    window.addEventListener('haven:customizations-ready', checkReady);
    window.addEventListener('haven:theme-changed', checkReady);
    window.addEventListener('haven:plugins-loaded', checkReady);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(checkReady).catch(() => {});
    }

    // Safety timeout
    setTimeout(dismissLoader, 4800);
  })();

  // ── Suppress false STUN/TURN unreachable warnings ──────────
  // WebKitGTK compiled without WebRTC has undefined RTCPeerConnection, causing false
  // "All STUN servers unreachable" errors across remote servers (e.g. haven.moviethingy.xyz).
  // 1. Purge any false STUN toasts from DOM immediately via MutationObserver.
  const noRtc = typeof window.RTCPeerConnection === 'undefined';
  const isStunWarning = (text) => {
    return noRtc && typeof text === 'string' && (
      text.includes('Voice connection servers (STUN) are unreachable') ||
      text.includes('Configured voice servers (STUN) are unreachable') ||
      text.includes('STUN servers failed probe')
    );
  };

  const killStunToast = (node) => {
    try {
      if (node && node.nodeType === 1) {
        if (isStunWarning(node.textContent)) {
          console.info('[haven-desktop] Purged false STUN toast from DOM');
          node.remove();
        }
      }
    } catch {}
  };
  try {
    const toastObs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const n of m.addedNodes) {
          killStunToast(n);
          if (n.querySelectorAll) n.querySelectorAll('.toast').forEach(killStunToast);
        }
      }
    });
    const root = document.documentElement || document;
    toastObs.observe(root, { childList: true, subtree: true });
  } catch {}

  // 2. Synchronously intercept window.app and patch _showToast and voice.
  let _havenApp = undefined;
  function patchApp(inst) {
    if (!inst || inst.__havenAppPatched) return;
    inst.__havenAppPatched = true;
    try {
      // Ensure channel template methods never throw TypeError on click
      if (typeof inst._channelTemplateExtras !== 'function') {
        inst._channelTemplateExtras = function () {
          return {
            topic: '',
            readOnly: false,
            announcement: false,
            slowMode: 0,
            mediaEnabled: true,
            voiceEnabled: true
          };
        };
      }
      if (typeof inst._resetChannelTemplate !== 'function') {
        inst._resetChannelTemplate = function () {};
      }

      const origProto = Object.getPrototypeOf(inst);
      const origToast = (origProto && origProto._showToast) || inst._showToast;
      const safeToast = function (msg, ...args) {
        if (isStunWarning(msg)) {
          console.info('[haven-desktop] Dropped false STUN toast:', msg);
          return;
        }
        return origToast ? origToast.call(this, msg, ...args) : undefined;
      };
      inst._showToast = safeToast;
      if (origProto) origProto._showToast = safeToast;

      const sanitizeVoice = (v) => {
        if (!v || v.__havenVoicePatched || !noRtc) return;
        v.__havenVoicePatched = true;
        v.onConnectivityWarning = () => {};
        v._probeDefaultStun = () => Promise.resolve();
        v._probeConfiguredStun = () => Promise.resolve();
      };
      if (inst.voice) sanitizeVoice(inst.voice);
      let _v = inst.voice;
      try {
        Object.defineProperty(inst, 'voice', {
          configurable: true,
          enumerable: true,
          get() { return _v; },
          set(v) { _v = v; if (v) sanitizeVoice(v); }
        });
      } catch {}

      const hookChannelSocket = (s) => {
        if (!s || s.__havenChannelHooked) return;
        s.__havenChannelHooked = true;
        s.on('channel-joined', (ch) => {
          if (!ch || !ch.code) return;
          // Haven re-emits join-channel on reconnect/refresh, so only react
          // to a join the user just asked for through the rescue below.
          const pending = window.__havenJoinPending;
          if (!pending) return;
          const fresh = Date.now() - pending.at < 5000;
          if (pending.code !== ch.code && !fresh) return;
          window.__havenJoinPending = null;
          try {
            if (inst.channels && !inst.channels.some((c) => c.code === ch.code)) {
              inst.channels.push(ch);
              inst._renderChannels?.();
            }
            inst._showToast?.(`Joined #${ch.name || ch.code}`, 'success');
            setTimeout(() => {
              inst.switchChannel?.(ch.code);
            }, 60);
          } catch (err) {
            console.warn('[haven-desktop] channel-joined auto-switch error:', err);
          }
        });
      };
      if (inst.socket) hookChannelSocket(inst.socket);
      let _s = inst.socket;
      try {
        Object.defineProperty(inst, 'socket', {
          configurable: true,
          enumerable: true,
          get() { return _s; },
          set(s) { _s = s; if (s) hookChannelSocket(s); }
        });
      } catch {}
    } catch (e) {
      console.warn('[haven-desktop] patchApp error:', e);
    }
  }

  // ── Universal Channel Join & Create Rescue ─────────────────
  // Resolves non-working "Join" and "Create" / "+" channel buttons across all OSs
  // and layout plugins (standard sidebar, mod mode, ChannelTabsLayout modal).
  // 1. Uncaps input maxlength and parses full invite URLs (https://.../c/<code>, ?invite=<code>)
  // 2. Safely extracts payloads and spreads channel template options without throwing
  // 3. Emits join-channel and create-channel directly through the active socket
  // 4. Provides clear toast notifications and auto-switches to newly joined channels
  (function initChannelControlsRescue() {
    function sanitizeChannelCode(raw) {
      if (!raw || typeof raw !== 'string') return '';
      let s = raw.trim();
      const matchC = s.match(/(?:\/c\/|\/join\/)([a-zA-Z0-9_-]+)/i);
      if (matchC) return matchC[1];
      const matchInvite = s.match(/[?&]invite=([a-zA-Z0-9_-]+)/i);
      if (matchInvite) return matchInvite[1];
      try {
        if (s.startsWith('http://') || s.startsWith('https://')) {
          const u = new URL(s);
          const parts = u.pathname.split('/').filter(Boolean);
          if (parts.length > 0) return parts[parts.length - 1];
        }
      } catch {}
      if (/^[a-fA-F0-9]{8}$/.test(s)) return s.toLowerCase();
      return s;
    }

    function ensureInputAttributes() {
      const codeInput = document.getElementById('channel-code-input');
      if (codeInput) {
        if (codeInput.hasAttribute('maxlength') && codeInput.getAttribute('maxlength') === '8') {
          codeInput.setAttribute('maxlength', '256');
        }
        if (!codeInput.__havenPasteHooked) {
          codeInput.__havenPasteHooked = true;
          codeInput.addEventListener('paste', (e) => {
            const pasted = e.clipboardData?.getData('text/plain');
            if (pasted) {
              const cleaned = sanitizeChannelCode(pasted);
              if (cleaned && cleaned !== pasted) {
                e.preventDefault();
                codeInput.value = cleaned;
                codeInput.dispatchEvent(new Event('input', { bubbles: true }));
              }
            }
          });
        }
      }
    }

    function executeJoinChannel() {
      const codeInput = document.getElementById('channel-code-input');
      if (!codeInput) return false;
      const raw = codeInput.value;
      const code = sanitizeChannelCode(raw);
      if (!code) {
        window.app?._showToast?.('Please enter a channel code or invite link', 'error');
        return false;
      }
      const sock = window.app?.socket || window.havenSocket;
      if (!sock) {
        window.app?._showToast?.('Not connected to server', 'error');
        return false;
      }
      codeInput.value = '';
      window.app?._showToast?.(`Joining channel (${code})...`, 'info');
      window.__havenJoinPending = { code, at: Date.now() };
      sock.emit('join-channel', { code });

      const modal = document.getElementById('join-create-modal');
      if (modal && modal.style.display !== 'none') {
        modal.style.display = 'none';
        const channelsTab = document.querySelector('[data-channel-tab="channels"]');
        if (channelsTab) channelsTab.click();
      }
      return true;
    }

    function executeCreateChannel() {
      const nameInput = document.getElementById('new-channel-name');
      if (!nameInput) return false;
      const name = nameInput.value.trim();
      if (!name) {
        window.app?._showToast?.('Please enter a channel name', 'error');
        return false;
      }
      const sock = window.app?.socket || window.havenSocket;
      if (!sock) {
        window.app?._showToast?.('Not connected to server', 'error');
        return false;
      }

      const isPrivate = document.getElementById('new-channel-private')?.checked || false;
      const temporary = document.getElementById('new-channel-temporary')?.checked || false;
      const duration = parseInt(document.getElementById('new-channel-duration')?.value, 10) || 24;
      const addAllMembers = document.getElementById('new-channel-add-all')?.checked || false;
      const isForum = document.getElementById('new-channel-forum')?.checked || false;

      let extras = {};
      if (typeof window.app?._channelTemplateExtras === 'function') {
        try { extras = window.app._channelTemplateExtras() || {}; } catch {}
      }

      const payload = {
        name,
        isPrivate,
        temporary,
        duration,
        addAllMembers,
        isForum,
        ...extras
      };

      sock.emit('create-channel', payload);
      if (typeof window.app?._resetChannelTemplate === 'function') {
        try { window.app._resetChannelTemplate(); } catch {}
      }
      nameInput.value = '';
      const pvt = document.getElementById('new-channel-private');
      if (pvt) pvt.checked = false;
      const tmp = document.getElementById('new-channel-temporary');
      if (tmp) tmp.checked = false;
      const all = document.getElementById('new-channel-add-all');
      if (all) all.checked = false;
      const durRow = document.getElementById('temp-channel-duration-row');
      if (durRow) durRow.style.display = 'none';

      window.app?._showToast?.(`Creating #${name}...`, 'info');

      const modal = document.getElementById('join-create-modal');
      if (modal && modal.style.display !== 'none') {
        modal.style.display = 'none';
        const channelsTab = document.querySelector('[data-channel-tab="channels"]');
        if (channelsTab) channelsTab.click();
      }
      return true;
    }

    // Delegated capture click listener
    document.addEventListener('click', (e) => {
      if (e.target?.closest?.('#join-section-close')) {
        e.preventDefault();
        e.stopPropagation();
        const body = document.getElementById('join-section-body');
        const arrow = document.getElementById('join-section-arrow');
        body?.classList.add('collapsed');
        arrow?.classList.add('collapsed');
        localStorage.setItem('haven_join_collapsed', '1');
        return;
      }
      if (e.target?.closest?.('#create-section-close')) {
        e.preventDefault();
        e.stopPropagation();
        const body = document.getElementById('create-section-body');
        const arrow = document.getElementById('create-section-arrow');
        body?.classList.add('collapsed');
        arrow?.classList.add('collapsed');
        localStorage.setItem('haven_create_collapsed', '1');
        return;
      }
      if (e.target?.closest?.('#join-create-modal-close, #close-join-create-btn')) {
        e.preventDefault();
        e.stopPropagation();
        const modal = document.getElementById('join-create-modal');
        if (modal) modal.style.display = 'none';
        return;
      }
      if (e.target?.closest?.('#join-channel-btn')) {
        e.preventDefault();
        e.stopPropagation();
        executeJoinChannel();
        return;
      }
      if (e.target?.closest?.('#create-channel-btn')) {
        e.preventDefault();
        e.stopPropagation();
        executeCreateChannel();
        return;
      }
    }, true);

    // Delegated capture keydown listener for Enter key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (e.target?.id === 'channel-code-input') {
          e.preventDefault();
          e.stopPropagation();
          executeJoinChannel();
          return;
        }
        if (e.target?.id === 'new-channel-name') {
          e.preventDefault();
          e.stopPropagation();
          executeCreateChannel();
          return;
        }
      }
    }, true);

    // Periodic & DOM check for input attributes
    setInterval(ensureInputAttributes, 1000);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', ensureInputAttributes, { once: true });
    } else {
      ensureInputAttributes();
    }
  })();

  try {
    Object.defineProperty(window, 'app', {
      configurable: true,
      enumerable: true,
      get() { return _havenApp; },
      set(inst) {
        _havenApp = inst;
        if (inst) patchApp(inst);
      }
    });
  } catch {}

  let havenFocused = document.hasFocus();
  const patchSocketEmit = () => {
    const proto = window.io?.Socket?.prototype;
    if (!proto || proto.__havenFocusPatched) return !!proto;
    const orig = proto.emit;
    proto.emit = function (ev, data, ...rest) { return orig.call(this, ev, ev === 'visibility-change' && data && typeof data.visible === 'boolean' ? { ...data, visible: data.visible && havenFocused } : data, ...rest); };
    proto.__havenFocusPatched = true;
    return true;
  };
  let patchTries = 0;
  const patchTimer = setInterval(() => (patchSocketEmit() || ++patchTries > 480) && clearInterval(patchTimer), 250);
  window.__havenFocus = (f) => { havenFocused = !!f; window.app?.socket?.emit?.('visibility-change', { visible: !document.hidden }); };
  document.addEventListener('DOMContentLoaded', () => { havenFocused = document.hasFocus(); });
  window.addEventListener('focus', () => havenFocused || window.__havenFocus(true));
  async function listen(event, handler) {
    const eventApi = window.__TAURI__?.event;
    if (!eventApi?.listen) return () => {};
    return eventApi.listen(event, (e) => handler(e.payload));
  }
  function detectPlatform() {
    const ua = navigator.userAgent || '';
    if (/Windows/i.test(ua)) return 'win32';
    if (/Mac OS|Macintosh/i.test(ua)) return 'darwin';
    return 'linux';
  }
  const nativeOpen = window.open;
  const popup = (href, target, features) => (nativeOpen && nativeOpen.call(window, href, target, features)) || { closed: false, close() { this.closed = true; }, focus() {}, blur() {}, postMessage() {}, location: { href } };
  function navigateDeepLink(info) {
    const { code, messageId, url } = info || {};
    try {
      if (code && window.app?.switchChannel) {
        window.app.switchChannel(code);
        if (messageId && window.app?._jumpToMessage) {
          const mid = parseInt(messageId, 10);
          if (mid) setTimeout(() => { try { window.app._jumpToMessage(mid); } catch {} }, 600);
        }
        return true;
      }
    } catch {}
    if (typeof url === 'string' && url) window.location.assign(url);
    return false;
  }
  function parseDeepLink(u) {
    const m = /^\/c\/([A-Za-z0-9_-]+)/.exec(u.pathname);
    const code = m ? m[1] : (u.searchParams.get('channel') || '');
    const messageId = u.searchParams.get('message') || '';
    return (code || messageId || /^\/app(\.html)?$/i.test(u.pathname)) ? { code, messageId, url: u.href } : null;
  }
  window.open = function (url, target, features) {
    try {
      const u = new URL(url, window.location.href);
      if (u.origin === window.location.origin) {
        const dl = parseDeepLink(u);
        if (dl) { navigateDeepLink(dl); return null; }
        return popup(u.href, target, features);
      }
      if (/^\/api\/auth\/SSO$/i.test(u.pathname)) return popup(u.href, target, features);
      const hist = window.havenDesktop?.initialServerHistory;
      if (Array.isArray(hist) && hist.some((h) => { try { return new URL(h.url).origin === u.origin; } catch { return false; } })) {
        invoke('nav_switch_server', { serverUrl: u.href, action: listAction({ user: true }) }).catch(() => {});
        return null;
      }
      if (u.protocol === 'http:' || u.protocol === 'https:') { if (nativeOpen) nativeOpen.call(window, u.href, '_blank'); }
    } catch {}
    return null;
  };
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || a.target !== '_blank' || a.hasAttribute('download')) return;
    e.preventDefault();
    window.open(a.href, '_blank');
  }, true);
  let lastTheme = '';
  function syncTheme() {
    try {
      const root = document.documentElement;
      let theme = root.getAttribute('data-theme') || '';
      const saved = localStorage.getItem('haven-theme') || '';
      if (saved.startsWith('file:')) theme = saved.slice(5).replace(/\.css$/i, '');
      const cs = getComputedStyle(root);
      const bg = (cs.getPropertyValue('--bg-primary') || '').trim();
      const accent = (cs.getPropertyValue('--accent') || '').trim();
      const key = theme + '|' + bg + '|' + accent;
      if (key === lastTheme) return;
      lastTheme = key;
      invoke('theme_colors', { theme, bg, accent }).catch(() => {});
      bg && accent && localStorage.setItem('haven-desktop-colors', JSON.stringify({ bg, accent, text: (cs.getPropertyValue('--text-primary') || '').trim(), muted: (cs.getPropertyValue('--text-muted') || '').trim() }));
    } catch {}
  }
  function watchTheme() {
    const root = document.documentElement;
    if (!root) return false;
    new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
    syncTheme();
    return true;
  }
  if (!watchTheme()) window.addEventListener('DOMContentLoaded', watchTheme, { once: true });
  window.addEventListener('load', () => { syncTheme(); setTimeout(syncTheme, 1500); });
  window.addEventListener('storage', syncTheme);
  if (document.documentElement) {
    document.documentElement.setAttribute('data-desktop-app', '1');
  } else {
    window.addEventListener('DOMContentLoaded', () => { document.documentElement.setAttribute('data-desktop-app', '1'); }, { once: true });
  }
  function injectBraidDesktopCss() {
    if (document.getElementById('haven-desktop-braid-gap')) return;
    const el = document.createElement('style');
    el.id = 'haven-desktop-braid-gap';
    el.textContent = 'html[data-braid-layout="1"][data-desktop-app]{--thread-footer-offset:0px}'
      + 'html[data-braid-layout="1"][data-desktop-app] .status-bar,'
      + 'html[data-braid-layout="1"][data-desktop-app] #status-bar{display:none!important;height:0!important;min-height:0!important;padding:0!important;border:0!important;overflow:hidden!important}'
      + 'html[data-braid-layout="1"].braid-status-open[data-desktop-app] .status-bar,'
      + 'html[data-braid-layout="1"].braid-status-open[data-desktop-app] #status-bar{display:flex!important;height:auto!important;min-height:1.75rem!important;padding:.3125rem 1rem!important;overflow:visible!important}'
      + 'html[data-braid-layout="1"] #app-body{flex:1 1 auto!important;height:auto!important;min-height:0}'
      + '#section-desktop-app .desktop-pref-row:has(#pref-hide-menu-bar){display:none!important}';
    (document.head || document.documentElement).appendChild(el);
  }
  if (document.head) injectBraidDesktopCss();
  else window.addEventListener('DOMContentLoaded', injectBraidDesktopCss, { once: true });
  const SERVER_LOCALE_KEY = 'haven_locale';
  let _syncingLocale = false;
  let i18nState = (_initSnap && _initSnap.i18n) || { preference: 'auto', locale: 'en', systemLocale: 'en', isPreferenceStored: false, direction: 'ltr', supportedLocales: [], messages: {} };
  function t(key, values) {
    let out = (i18nState.messages && i18nState.messages[key]) || key;
    if (values && typeof values === 'object') {
      for (const [k, v] of Object.entries(values)) out = out.replaceAll(`{${k}}`, String(v));
    }
    return out;
  }
  function setI18nText(el, key, values, prefix = '', suffix = '') {
    if (!el) return;
    el.textContent = `${prefix}${t(key, values)}${suffix}`;
  }
  const _i18nHooks = [];
  function syncDesktopLocaleToPage(state) {
    if (!state) return;
    const prev = i18nState.locale;
    i18nState = state;
    if (state.isPreferenceStored && typeof Storage !== 'undefined') {
      _syncingLocale = true;
      try {
        const cur = localStorage.getItem(SERVER_LOCALE_KEY);
        if (state.preference === 'auto' || state.preference === 'system') {
          if (cur !== null) localStorage.removeItem(SERVER_LOCALE_KEY);
        } else if (cur !== state.preference) {
          localStorage.setItem(SERVER_LOCALE_KEY, state.preference);
        }
      } catch {}
      _syncingLocale = false;
    }
    _i18nHooks.forEach((fn) => { try { fn(state); } catch {} });
    if (prev !== state.locale) {
      window.dispatchEvent(new CustomEvent('haven-desktop-language-changed', { detail: { ...state } }));
      try { window.i18n?.setLanguage?.(state.preference === 'auto' ? 'auto' : state.locale); } catch {}
    }
  }
  if (typeof Storage !== 'undefined') {
    const natSet = Storage.prototype.setItem;
    const natRem = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (k, v) {
      const r = natSet.call(this, k, v);
      if (!_syncingLocale && this === window.localStorage && k === SERVER_LOCALE_KEY) invoke('i18n_set_language', { preference: String(v || 'auto') }).catch(() => {});
      return r;
    };
    Storage.prototype.removeItem = function (k) {
      const r = natRem.call(this, k);
      if (!_syncingLocale && this === window.localStorage && k === SERVER_LOCALE_KEY) invoke('i18n_set_language', { preference: 'auto' }).catch(() => {});
      return r;
    };
  }
  let lastReportedServerLang = '';
  function reportServerLanguageState(force) {
    const si = window.i18n;
    const pref = String((si && si.preference) || (function () { try { return localStorage.getItem(SERVER_LOCALE_KEY); } catch { return null; } })() || 'auto');
    const loc = String((si && si.locale) || document.documentElement?.lang || '');
    if (!loc) return;
    const sig = `${pref}:${loc}`;
    if (!force && sig === lastReportedServerLang) return;
    lastReportedServerLang = sig;
    invoke('i18n_server_state', { preference: pref, locale: loc }).catch(() => {});
  }
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(reportServerLanguageState, 0);
    setTimeout(reportServerLanguageState, 500);
    setTimeout(reportServerLanguageState, 2000);
    if (document.documentElement) new MutationObserver(() => reportServerLanguageState(false)).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  });
  document.addEventListener('haven:localechange', () => reportServerLanguageState(false));
  window.addEventListener('languagechange', () => invoke('i18n_refresh_automatic').catch(() => {}));
  invoke('i18n_get_state').then((s) => { if (s) syncDesktopLocaleToPage(s); }).catch(() => {});
  listen('i18n:changed', (s) => { if (s) syncDesktopLocaleToPage(s); });
  listen('i18n:became-active', () => reportServerLanguageState(true));
  listen('server:log', (d) => { if (d && d.text) console.log('[Haven Server]', d.text); });
  listen('audio:share-mode', (mode) => { window.__havenShareAudioMode = mode || null; document.dispatchEvent(new CustomEvent('haven:share-audio-mode', { detail: mode || null })); });
  const VIDEO_PREFS = new Set(['auto', 'hardware', 'h264', 'vp8', 'vp9', 'av1', 'h265']);
  const AUX_CODECS = new Set(['video/rtx', 'video/red', 'video/ulpfec', 'video/flexfec-03']);
  const normEncPref = (v) => (VIDEO_PREFS.has(v) ? v : 'hardware');
  const codecFam = (c) => { const m = c?.mimeType?.toLowerCase(); return m === 'video/hevc' ? 'h265' : (m?.startsWith('video/') ? m.slice(6) : null); };
  const fmtpMap = (c) => new Map(String(c?.sdpFmtpLine || '').split(';').map((p) => p.trim().toLowerCase().split('=', 2)));
  const isHwH264 = (c) => { if (codecFam(c) !== 'h264') return false; const m = fmtpMap(c); return m.get('packetization-mode') === '1' && m.get('profile-level-id') === '42e01f'; };
  const codecRank = (c, fam) => { const m = fmtpMap(c); return fam === 'h264' ? (isHwH264(c) ? 0 : m.get('packetization-mode') === '1' ? 1 : 2) : (fam === 'vp9' ? (m.get('profile-id') === '0' ? 0 : 1) : 0); };
  function applyVideoEncoderPreference(transceiver, codecs, requested, hwAvail) {
    const preference = normEncPref(requested);
    if (!transceiver?.setCodecPreferences || !Array.isArray(codecs)) return { applied: false, preference, reason: 'unsupported' };
    if (preference === 'auto') { try { transceiver.setCodecPreferences([]); return { applied: true, preference, codec: 'auto' }; } catch { return { applied: false, preference, reason: 'rejected' }; } }
    if (preference === 'hardware' && !hwAvail) return { applied: false, preference, reason: 'hardware-unavailable' };
    const family = preference === 'hardware' ? 'h264' : preference;
    let primary = codecs.filter((c) => codecFam(c) === family);
    if (!primary.length) return { applied: false, preference, reason: 'codec-unavailable' };
    primary = primary.map((codec, i) => ({ codec, i })).sort((a, b) => codecRank(a.codec, family) - codecRank(b.codec, family) || a.i - b.i).map((x) => x.codec);
    const aux = codecs.filter((c) => AUX_CODECS.has(c?.mimeType?.toLowerCase()));
    const prefSet = new Set([...primary, ...aux]);
    const rest = codecs.filter((c) => !prefSet.has(c));
    try {
      transceiver.setCodecPreferences([...primary, ...rest, ...aux]);
      return { applied: true, preference, codec: family, mimeType: primary[0].mimeType, sdpFmtpLine: primary[0].sdpFmtpLine || '' };
    } catch { return { applied: false, preference, codec: family, reason: 'rejected' }; }
  }
  const _displayVideoTracks = new WeakSet();
  const _screenShareTransceivers = new WeakMap();
  const _encoderStatsTimers = new WeakMap();
  const _encoderStatsGens = new WeakMap();
  let _activeDisplayVideoTrack = null;
  let _gpuConfirmedTrack = null;
  let _videoEncoderConfig = { preference: 'hardware', hardwareAvailable: false, hardwareStatus: 'unavailable' };
  const encLabel = (p) => ({ auto: t('screenPicker.automaticEncoder'), hardware: t('screenPicker.hardwareH264'), h264: 'H.264', vp8: 'VP8', vp9: 'VP9', av1: 'AV1', h265: 'H.265 / HEVC' }[p] || p);
  function publishVideoEncoderStatus(status) {
    const detail = { ...status, timestamp: Date.now() };
    window.__havenShareVideoEncoder = detail;
    window.dispatchEvent(new CustomEvent('haven:share-video-encoder', { detail }));
    if (!document.body) return;
    let badge = document.getElementById('haven-video-encoder-status');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'haven-video-encoder-status';
      badge.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483647;padding:7px 10px;border-radius:7px;background:rgba(17,20,31,.94);border:1px solid rgba(128,105,232,.55);color:#ddd;font:12px/1.35 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.35);pointer-events:none';
      document.body.appendChild(badge);
    }
    if (status.powerEfficientEncoder === true && status.track) _gpuConfirmedTrack = status.track;
    const gpuLatched = !!_gpuConfirmedTrack && _gpuConfirmedTrack.readyState === 'live' && _gpuConfirmedTrack === _activeDisplayVideoTrack;
    if (!gpuLatched && _gpuConfirmedTrack?.readyState !== 'live') _gpuConfirmedTrack = null;
    const codec = status.mimeType?.replace(/^video\//i, '').toUpperCase() || encLabel(status.preference);
    const acceleration = (gpuLatched || status.powerEfficientEncoder === true) ? t('screenEncoder.gpuConfirmed') : status.powerEfficientEncoder === false ? t('screenEncoder.software') : (status.hardwareAvailable && codec.includes('H264')) ? t('screenEncoder.gpuPending') : (!status.hardwareAvailable && status.preference === 'hardware') ? t('screenEncoder.gpuUnavailable') : t('screenEncoder.browserManaged');
    badge.textContent = t('screenEncoder.status', { codec, acceleration });
    badge.title = [status.encoderImplementation, status.sdpFmtpLine, status.reason].filter(Boolean).join(' • ');
  }
  function clearVideoEncoderStatus() {
    document.getElementById('haven-video-encoder-status')?.remove();
    window.__havenShareVideoEncoder = null;
    _gpuConfirmedTrack = null;
  }
  function configureScreenShareTransceiver(track, transceiver) {
    if (!transceiver || transceiver.stopped || (track?.kind && track.kind !== 'video')) return;
    if (!_displayVideoTracks.has(track) || track.readyState !== 'live') {
      if (_screenShareTransceivers.has(transceiver)) { try { transceiver.setCodecPreferences([]); } catch {} _screenShareTransceivers.delete(transceiver); }
      return;
    }
    const codecs = window.RTCRtpSender?.getCapabilities?.('video')?.codecs;
    const preference = normEncPref(_videoEncoderConfig.preference);
    const res = applyVideoEncoderPreference(transceiver, codecs, preference, _videoEncoderConfig.hardwareAvailable);
    if (res.applied) {
      _screenShareTransceivers.set(transceiver, { ...res, track });
      publishVideoEncoderStatus({ phase: 'requested', ...res, hardwareAvailable: _videoEncoderConfig.hardwareAvailable, hardwareStatus: _videoEncoderConfig.hardwareStatus });
    } else {
      if (_screenShareTransceivers.has(transceiver)) { try { transceiver.setCodecPreferences([]); } catch {} _screenShareTransceivers.delete(transceiver); }
      publishVideoEncoderStatus({ phase: 'fallback', preference, reason: res.reason, hardwareAvailable: _videoEncoderConfig.hardwareAvailable, hardwareStatus: _videoEncoderConfig.hardwareStatus });
    }
  }
  async function reportNegotiatedScreenEncoder(peer) {
    let hasLive = false, reported = false;
    for (const tr of peer.getTransceivers()) {
      const st = _screenShareTransceivers.get(tr);
      if (!st) continue;
      const track = tr.sender.track;
      if (track?.readyState !== 'live' || track !== _activeDisplayVideoTrack) { if (_screenShareTransceivers.get(tr) === st) _screenShareTransceivers.delete(tr); continue; }
      hasLive = true;
      try {
        const stats = await tr.sender.getStats();
        if (_screenShareTransceivers.get(tr) !== st || track.readyState !== 'live' || tr.sender.track !== track) { _screenShareTransceivers.delete(tr); continue; }
        const entries = [...stats.values()];
        const out = entries.find((s) => s.type === 'outbound-rtp' && (s.kind === 'video' || s.mediaType === 'video'));
        const codec = entries.find((s) => s.id === out?.codecId);
        if (!out || !codec) continue;
        publishVideoEncoderStatus({ phase: 'negotiated', preference: st.preference, track, mimeType: codec.mimeType, sdpFmtpLine: codec.sdpFmtpLine || '', encoderImplementation: out.encoderImplementation || null, powerEfficientEncoder: out.powerEfficientEncoder, hardwareAvailable: _videoEncoderConfig.hardwareAvailable, hardwareStatus: _videoEncoderConfig.hardwareStatus, frameWidth: out.frameWidth, frameHeight: out.frameHeight, framesPerSecond: out.framesPerSecond });
        reported = true;
      } catch {}
    }
    if (!hasLive && _activeDisplayVideoTrack?.readyState !== 'live') clearVideoEncoderStatus();
    return { hasLive, reported };
  }
  function scheduleScreenEncoderReport(peer, attempt = 0, gen = null) {
    if (gen === null) { gen = (_encoderStatsGens.get(peer) || 0) + 1; _encoderStatsGens.set(peer, gen); }
    if (_encoderStatsGens.get(peer) !== gen) return;
    const prev = _encoderStatsTimers.get(peer);
    if (prev) clearTimeout(prev);
    _encoderStatsTimers.set(peer, setTimeout(async () => {
      _encoderStatsTimers.delete(peer);
      const r = await reportNegotiatedScreenEncoder(peer);
      if (_encoderStatsGens.get(peer) === gen && r.hasLive && !r.reported && attempt < 15) scheduleScreenEncoderReport(peer, attempt + 1, gen);
    }, attempt === 0 ? 500 : 2000));
  }
  function installScreenShareEncodingOverride() {
    if (!window.RTCPeerConnection || !window.RTCRtpSender) return false;
    const pp = window.RTCPeerConnection.prototype;
    const oAddTrack = pp.addTrack, oAddTr = pp.addTransceiver, oOffer = pp.createOffer, oAns = pp.createAnswer, oRemote = pp.setRemoteDescription;
    const tp = window.MediaStreamTrack?.prototype, oStop = tp?.stop;
    const cfgAll = (peer) => { for (const tr of peer.getTransceivers()) { const trk = tr?.sender?.track; if (trk && trk.readyState === 'live' && _displayVideoTracks.has(trk)) configureScreenShareTransceiver(trk, tr); } };
    pp.addTrack = function (track, ...streams) { const s = oAddTrack.call(this, track, ...streams); configureScreenShareTransceiver(track, this.getTransceivers().find((x) => x.sender === s)); return s; };
    pp.addTransceiver = function (tok, init) { const tr = oAddTr.call(this, tok, init); if (typeof tok !== 'string') configureScreenShareTransceiver(tok, tr); return tr; };
    pp.createOffer = function (...a) { cfgAll(this); return oOffer.apply(this, a); };
    pp.createAnswer = function (...a) { cfgAll(this); return oAns.apply(this, a); };
    pp.setRemoteDescription = function (...a) { const op = oRemote.apply(this, a); return op?.then ? op.then((r) => { scheduleScreenEncoderReport(this); return r; }) : op; };
    if (tp && oStop) tp.stop = function (...a) { const isD = _displayVideoTracks.has(this); const r = oStop.apply(this, a); if (isD && _activeDisplayVideoTrack === this) { _displayVideoTracks.delete(this); _activeDisplayVideoTrack = null; clearVideoEncoderStatus(); } return r; };
    return true;
  }
  if (!installScreenShareEncodingOverride()) window.addEventListener('DOMContentLoaded', installScreenShareEncodingOverride, { once: true });
  (function voiceOverlayReporter() {
    let timer = null, lastSent = '', socket = null, rosters = Object.create(null), asked = Object.create(null), seq = 0;
    const messages = [];
    const call = (fn, fb) => { try { return fn(); } catch { return fb; } };
    const overlayText = (raw) => {
      if (typeof raw !== 'string') return '';
      try { const p = JSON.parse(raw); if (p && p.v && p.ct) return null; } catch {}
      return raw.replace(/\|\|[\s\S]*?\|\|/g, '▒▒▒').replace(/<a?:([A-Za-z0-9_]{2,32}):\d{15,25}>/g, ':$1:');
    };
    const keptQuiet = (app, code, m) => !!(m.silent || m.burn_seconds > 0 || call(() => JSON.parse(localStorage.getItem('haven_muted_channels') || '[]').includes(code), false) || call(() => m.user_id != null && app._mutedUserIds().has(Number(m.user_id)), false));
    const hookSock = (app) => {
      if (!app.socket || app.socket === socket || typeof app.socket.on !== 'function') return;
      socket = app.socket;
      rosters = Object.create(null);
      asked = Object.create(null);
      socket.on('voice-users-update', (d) => { if (d && typeof d.channelCode === 'string' && Array.isArray(d.users)) rosters[d.channelCode] = d.users; });
      socket.on('new-message', (d) => {
        const m = d && d.message, v = app.voice;
        if (!m || !v || !v.inVoice || d.channelCode !== v.currentChannel || keptQuiet(app, d.channelCode, m)) return;
        setTimeout(() => {
          const content = overlayText(m.content);
          if (content === null) return;
          messages.push({ seq: ++seq, channel: d.channelCode, userId: m.user_id, username: m.username, content });
          if (messages.length > 10) messages.shift();
        }, 400);
      });
    };
    const buildReport = () => {
      const app = window.app;
      if (!app || !app.voice || !app.user) return null;
      hookSock(app);
      const v = app.voice, me = app.user, code = v.inVoice ? v.currentChannel : null;
      if (!code) return { inVoice: false };
      let roster = rosters[code];
      if (!roster && app._lastVoiceUsersChannel === code && Array.isArray(app._lastVoiceUsers)) roster = app._lastVoiceUsers;
      if (!rosters[code] && !asked[code] && socket) { asked[code] = true; call(() => socket.emit('request-voice-users', { code, iAmInVoice: true })); }
      roster = (roster || []).slice();
      if (!roster.some((u) => u && u.id === me.id)) roster.unshift({ id: me.id, username: me.displayName || me.username, roleColor: me.roleColor });
      const nick = (id, name) => call(() => (app._getNickname ? app._getNickname(id, name) : name), name);
      const member = (id) => call(() => (app._memberById ? app._memberById(id) : null), null);
      const absAv = (raw) => {
        if (typeof raw !== 'string' || !raw.trim()) return '';
        try { const u = new URL(raw, window.location.href); return u.origin === window.location.origin ? u.href : ''; } catch { return ''; }
      };
      const talking = v.talkingState instanceof Map ? v.talkingState : new Map();
      const ch = (app.channels || []).find((c) => c && c.code === code);
      return {
        inVoice: true,
        channelName: String((ch && ch.name) || ''),
        users: roster.filter(Boolean).map((u) => {
          const self = u.id === me.id, mb = member(u.id) || {};
          return { id: u.id, name: nick(u.id, u.username), color: u.roleColor || mb.roleColor || null, avatar: absAv(mb.avatar || u.avatar || (self ? me.avatar : null)), isSelf: self, isBot: !!u.isBot, talking: !!(self ? talking.get('self') : talking.get(u.id)), muted: self ? !!v.isMuted : !!u.isMuted, deafened: self ? !!v.isDeafened : !!u.isDeafened };
        }),
        messages: messages.filter((m) => m.channel === code).map((m) => ({ seq: m.seq, name: nick(m.userId, m.username), color: (member(m.userId) || {}).roleColor || null, content: typeof m.content === 'string' ? m.content : '' })),
      };
    };
    const tick = () => {
      const r = call(buildReport, null) || { inVoice: false };
      const sig = JSON.stringify(r);
      if (sig === lastSent) return;
      lastSent = sig;
      invoke('voice_overlay_report', { report: r }).catch(() => {});
    };
    const setEn = (on) => {
      if (on === true && !timer) { lastSent = ''; timer = setInterval(tick, 150); tick(); }
      else if (on !== true && timer) { clearInterval(timer); timer = null; }
    };
    listen('voice-overlay:enabled', setEn);
    invoke('voice_overlay_enabled').then(setEn).catch(() => {});
  })();
  let _audioWorkletNode = null;
  let _audioCtx = null;
  let _audioDestination = null;
  let _capturedAudioPid = null;
  let _activeAudioCaptureId = 0;
  let _activeShareId = 0;
  let _displayMediaPending = false;
  let _audioBufferQueue = [];
  let _audioPacketsReceived = 0;
  let _ipcDataCount = 0;
  let _lastNativeStatus = null;
  function pcmFromPayload(pcmData) {
    const raw = (pcmData && typeof pcmData === 'object' && !(pcmData instanceof ArrayBuffer) && !ArrayBuffer.isView(pcmData) && !Array.isArray(pcmData) && pcmData.buffer) ? pcmData.buffer : pcmData;
    if (raw instanceof Float32Array) return raw;
    if (raw instanceof ArrayBuffer) return new Float32Array(raw);
    if (ArrayBuffer.isView(raw)) {
      const bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
      const aligned = new ArrayBuffer(bytes.length);
      new Uint8Array(aligned).set(bytes);
      return new Float32Array(aligned);
    }
    if (Array.isArray(raw)) return new Float32Array(raw);
    return null;
  }
  listen('audio:capture-status', (status) => {
    if (status && typeof status === 'object' && status.captureId && _activeAudioCaptureId && status.captureId !== _activeAudioCaptureId) return;
    _lastNativeStatus = status;
  });
  listen('audio:capture-data', (pkt) => {
    if (pkt && typeof pkt === 'object' && pkt.captureId && _activeAudioCaptureId && pkt.captureId !== _activeAudioCaptureId) return;
    if (pkt && typeof pkt === 'object' && typeof pkt.capturedAt === 'number' && Date.now() - pkt.capturedAt > 150) return;
    const samples = pcmFromPayload(pkt);
    if (!samples) return;
    _ipcDataCount++;
    if (_audioWorkletNode) { const copy = new Float32Array(samples); _audioWorkletNode.port.postMessage({ type: 'audio-data', samples: copy }, [copy.buffer]); }
    else if (window._havenAppAudioPush) window._havenAppAudioPush(samples);
    else { _audioBufferQueue.push(samples); if (_audioBufferQueue.length > 10) _audioBufferQueue.shift(); }
    _audioPacketsReceived++;
  });
  async function buildAudioPipeline() {
    _audioPacketsReceived = 0;
    _ipcDataCount = 0;
    _audioBufferQueue = [];
    try {
      _audioCtx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
      if (_audioCtx.state === 'suspended') await _audioCtx.resume();
      const workletSrc = `class AppAudioProcessor extends AudioWorkletProcessor{constructor(){super();this._ring=new Float32Array(4800);this._w=0;this._r=0;this._a=0;this.port.onmessage=(e)=>{if(e.data.type!=='audio-data')return;const s=e.data.samples,cap=this._ring.length;const off=s.length>cap?s.length-cap:0;for(let i=off;i<s.length;i++){this._ring[this._w]=s[i];this._w=(this._w+1)%cap;if(this._a<cap)this._a++;else this._r=(this._r+1)%cap;}}}process(_i,o){const out=o[0];if(!out||!out.length)return true;const b=out[0],n=b.length,cap=this._ring.length;if(this._a<n){b.fill(0);this._r=this._w;this._a=0;for(let c=1;c<out.length;c++)out[c].fill(0);return true;}for(let i=0;i<n;i++){b[i]=this._ring[this._r];this._r=(this._r+1)%cap;}this._a-=n;for(let c=1;c<out.length;c++)out[c].set(b);return true;}}registerProcessor('app-audio-processor',AppAudioProcessor);`;
      const url = URL.createObjectURL(new Blob([workletSrc], { type: 'application/javascript' }));
      await _audioCtx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      _audioWorkletNode = new AudioWorkletNode(_audioCtx, 'app-audio-processor', { numberOfInputs: 0, outputChannelCount: [2] });
      _audioDestination = _audioCtx.createMediaStreamDestination();
      _audioWorkletNode.connect(_audioDestination);
      const silencer = _audioCtx.createGain();
      silencer.gain.value = 0;
      _audioWorkletNode.connect(silencer);
      silencer.connect(_audioCtx.destination);
      _audioBufferQueue.forEach((buf) => { const copy = new Float32Array(buf); _audioWorkletNode.port.postMessage({ type: 'audio-data', samples: copy }, [copy.buffer]); });
      _audioBufferQueue = [];
      window._havenAppAudioTrack = _audioDestination.stream.getAudioTracks()[0];
      window._havenAppAudioStream = _audioDestination.stream;
      window._havenAudioCtxMonitor = setInterval(() => { if (_audioCtx && _audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {}); }, 2000);
      return true;
    } catch {
      _audioWorkletNode = null;
      if (_audioCtx) { _audioCtx.close().catch(() => {}); _audioCtx = null; }
      _audioDestination = null;
    }
    try {
      _audioCtx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
      if (_audioCtx.state === 'suspended') await _audioCtx.resume();
      const scriptNode = _audioCtx.createScriptProcessor(2048, 1, 2);
      const ring = new Float32Array(4800);
      let wPos = 0, rPos = 0, avail = 0;
      window._havenAppAudioPush = (samples) => {
        const off = samples.length > ring.length ? samples.length - ring.length : 0;
        for (let i = off; i < samples.length; i++) {
          ring[wPos] = samples[i];
          wPos = (wPos + 1) % ring.length;
          if (avail < ring.length) avail++;
          else rPos = (rPos + 1) % ring.length;
        }
      };
      scriptNode.onaudioprocess = (e) => {
        const out = e.outputBuffer.getChannelData(0);
        if (avail < out.length) { out.fill(0); rPos = wPos; avail = 0; }
        else {
          for (let i = 0; i < out.length; i++) { out[i] = ring[rPos]; rPos = (rPos + 1) % ring.length; }
          avail -= out.length;
        }
        e.outputBuffer.getChannelData(1).set(out);
      };
      _audioDestination = _audioCtx.createMediaStreamDestination();
      scriptNode.connect(_audioDestination);
      const driver = _audioCtx.createConstantSource();
      driver.offset.value = 0;
      driver.connect(scriptNode);
      driver.start();
      const silencer = _audioCtx.createGain();
      silencer.gain.value = 0;
      scriptNode.connect(silencer);
      silencer.connect(_audioCtx.destination);
      _audioBufferQueue.forEach((buf) => window._havenAppAudioPush(buf));
      _audioBufferQueue = [];
      window._havenAppAudioTrack = _audioDestination.stream.getAudioTracks()[0];
      window._havenAppAudioStream = _audioDestination.stream;
      window._havenAudioCtxMonitor = setInterval(() => { if (_audioCtx && _audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {}); }, 2000);
      return true;
    } catch {
      if (_audioCtx) { _audioCtx.close().catch(() => {}); _audioCtx = null; }
      _audioDestination = null;
      window._havenAppAudioPush = null;
      return false;
    }
  }
  function teardownAudioPipeline(captureId) {
    if (captureId && _activeAudioCaptureId && captureId !== _activeAudioCaptureId) return Promise.resolve(false);
    const cid = captureId || _activeAudioCaptureId || 0;
    _activeAudioCaptureId = 0;
    const p = cid ? invoke('audio_stop_capture', { captureId: cid }).catch(() => false) : Promise.resolve(true);
    if (window._havenAudioCtxMonitor) { clearInterval(window._havenAudioCtxMonitor); window._havenAudioCtxMonitor = null; }
    try { _audioWorkletNode?.disconnect(); } catch {}
    _audioWorkletNode = null;
    _audioCtx?.close().catch(() => {});
    _audioCtx = null;
    _audioDestination = null;
    _capturedAudioPid = null;
    _audioBufferQueue = [];
    _audioPacketsReceived = 0;
    _ipcDataCount = 0;
    window._havenAppAudioTrack = null;
    window._havenAppAudioStream = null;
    window._havenAppAudioPush = null;
    return p;
  }
  async function listDevices(kind) {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    const fk = kind === 'audioinput' ? 'device.microphone' : 'device.speaker';
    return devices.filter((d) => d.kind === kind).map((d) => ({ deviceId: d.deviceId, label: d.label || t(fk, { id: String(d.deviceId || '').slice(0, 8) }), groupId: d.groupId }));
  }
  window.havenDesktop = {
    platform: detectPlatform(),
    isDesktopApp: true,
    pageFocusFollowsWindow: true,
    i18n: {
      getState: () => ({ ...i18nState }),
      getLocale: () => i18nState.locale,
      t,
      setLanguage: (preference) => invoke('i18n_set_language', { preference }),
    },
    switchServer: (url) => { invoke('nav_switch_server', { serverUrl: url, action: listAction({ user: true }) }).catch(() => {}); },
    backToWelcome: () => invoke('nav_back_to_welcome'),
    update: {
      download: () => invoke('update_download'),
      install: () => invoke('update_install'),
    },
    audio: {
      stopCapture: () => teardownAudioPipeline(),
      isSupported: () => invoke('audio_is_supported'),
      optOutOfDucking: async () => 0,
    },
    devices: {
      getInputs: () => listDevices('audioinput'),
      getOutputs: () => listDevices('audiooutput'),
      setOutput: async (deviceId) => {
        for (const el of document.querySelectorAll('audio, video')) { if (el.setSinkId) await el.setSinkId(deviceId); }
        return true;
      },
    },
    notify: (title, body, opts = {}) => invoke('notify', { opts: { title, body, ...opts } }),
    dismissNotification: (channelCode) => invoke('dismiss_notification', { channelCode: String(channelCode || '') }),
    shortcuts: {
      getConfig: () => invoke('shortcuts_get'),
      setConfig: (updates) => invoke('shortcuts_register', { updates }).then((res) => { refreshPttBinding(); return res; }),
    },
    setUnreadBadge: (hasUnread) => invoke('notification_badge', { hasUnread: !!hasUnread }),
    window: {
      minimize: () => invoke('window_minimize'),
      maximize: () => invoke('window_maximize'),
      close: () => invoke('window_close'),
    },
    getVersion: () => invoke('app_version'),
    clipboardWriteImage: (payload) => invoke('clipboard_write_image', { payload }),
    clipboardWriteText: (text) => invoke('clipboard_write_text', { text }),
    saveImage: ({ bytes, filename } = {}) => invoke('save_image', { payload: bytes || '', filename: filename || 'haven-image.png' }),
    getServerHistory: () => invoke('server_history_get'),
    serverListGated: true,
    addServerHistory: (url, name, opts) => invoke('server_history_add', { url, name: name == null ? null : String(name), opts: opts && typeof opts === 'object' ? opts : null, action: listAction(opts) }),
    removeServerHistory: (url, opts) => invoke('server_history_remove', { url, action: listAction(opts) }),
    getServerList: () => invoke('server_list_get'),
    setServerOrder: (urls) => invoke('server_list_set_order', { urls: Array.isArray(urls) ? urls : [] }),
    updateServerName: (url, name, opts) => invoke('server_history_update_name', { url, name: String(name ?? ''), opts: opts && typeof opts === 'object' ? opts : null, action: listAction(opts) }),
    initialServerList: (_initSnap && _initSnap.serverList) || null,
    initialServerHistory: (_initSnap && Array.isArray(_initSnap.serverHistory)) ? _initSnap.serverHistory : [],
    prefs: {
      get: () => invoke('desktop_get_prefs'),
      setStartOnLogin: (v) => invoke('desktop_set_start_on_login', { enabled: !!v }),
      setStartHidden: (v) => invoke('desktop_set_start_hidden', { enabled: !!v }),
      setMinimizeToTray: (v) => invoke('desktop_set_minimize_to_tray', { enabled: !!v }),
      setFlashTaskbar: (v) => invoke('desktop_set_flash_taskbar', { enabled: !!v }),
      setForceSDR: (v) => invoke('desktop_set_force_sdr', { enabled: !!v }),
      setHideMenuBar: (v) => invoke('desktop_set_hide_menu_bar', { enabled: !!v }),
      setDisableGpuVsync: (v) => invoke('desktop_set_disable_gpu_vsync', { enabled: !!v }),
      setUnlimitFrameRate: (v) => invoke('desktop_set_unlimit_frame_rate', { enabled: !!v }),
      setLinuxVaapiBypass: (v) => invoke('desktop_set_linux_vaapi_bypass', { enabled: !!v }),
      setLinuxForceX11: (v) => invoke('desktop_set_linux_force_x11', { enabled: !!v }),
      setLanguage: (v) => invoke('i18n_set_language', { preference: v }),
    },
    getServerBadges: () => invoke('get_server_badges'),
    serverMute: {
      getAll: () => invoke('server_mute_get_all'),
      set: (url, mode) => invoke('server_mute_set', { url: String(url || ''), mode: mode == null ? null : String(mode) }),
      onChanged: (cb) => typeof cb === 'function' && listen('server-mute:changed', (data) => { try { cb(data); } catch {} }),
    },
    reportKnownServerUrls: (urls) => invoke('report_known_server_urls', { urls: (Array.isArray(urls) ? urls : []).filter((u) => typeof u === 'string').slice(0, 500) }),
    appActivity: {
      status: () => invoke('app_activity_status'),
      enable: () => invoke('app_activity_enable', { action: { fresh: userActedJustNow() } }),
      disable: () => invoke('app_activity_disable'),
    },
  };
  const refreshServerSnapshots = () => {
    invoke('server_history_get').then((h) => { if (Array.isArray(h)) window.havenDesktop.initialServerHistory = h; }).catch(() => {});
    invoke('server_list_get').then((l) => { if (l) window.havenDesktop.initialServerList = l; }).catch(() => {});
  };
  refreshServerSnapshots();
  listen('server-list:changed', () => { refreshServerSnapshots(); window.dispatchEvent(new CustomEvent('haven-server-list-changed')); });
  listen('app-activity:update', (c) => document.dispatchEvent(new CustomEvent('haven:app-activity', { detail: { playing: c?.playing || null, listening: c?.listening || null } })));
  const _noteByChannel = new Map();
  class HavenNotification {
    constructor(title, opts = {}) {
      this._channelCode = opts.channelCode || opts.tag || '';
      this._onclick = null;
      if (this._channelCode) _noteByChannel.set(this._channelCode, this);
      invoke('notify', { opts: { title, body: opts.body || '', silent: !!opts.silent, channelCode: this._channelCode } }).catch(() => {});
    }
    set onclick(fn) { this._onclick = fn; }
    get onclick() { return this._onclick; }
    close() {
      if (this._channelCode) {
        if (_noteByChannel.get(this._channelCode) === this) _noteByChannel.delete(this._channelCode);
        invoke('dismiss_notification', { channelCode: this._channelCode }).catch(() => {});
      }
    }
    static get permission() { return 'granted'; }
    static requestPermission() { return Promise.resolve('granted'); }
  }
  window.Notification = HavenNotification;
  listen('notification-clicked', (channelCode) => {
    const n = channelCode ? _noteByChannel.get(channelCode) : null;
    if (n && typeof n._onclick === 'function') { try { n._onclick(); } catch {} return; }
    if (channelCode && window.app?.switchChannel) window.app.switchChannel(channelCode);
  });
  listen('app:navigate-deep-link', navigateDeepLink);
  listen('server-badge-update', (badgeMap) => { window.dispatchEvent(new CustomEvent('haven-server-badges', { detail: badgeMap })); });

  // ── Fullscreen overrides ─────────────────────────────────
  (function patchFullscreen() {
    let _fullscreenEl = null;

    function injectStyle() {
      const style = document.createElement('style');
      style.textContent = `
        .haven-manual-fullscreen {
          position: fixed !important; top: 0 !important; left: 0 !important;
          width: 100vw !important; height: 100vh !important;
          max-width: unset !important; max-height: unset !important;
          z-index: 2147483647 !important; background: #000 !important;
          object-fit: contain !important; margin: 0 !important; padding: 0 !important;
          border: none !important; border-radius: 0 !important;
          inset: 0 !important; overflow: hidden !important;
        }
      `;
      document.head.appendChild(style);
    }
    if (document.head) injectStyle();
    else window.addEventListener('DOMContentLoaded', injectStyle, { once: true });

    let ownPopover = false;
    const topLayer = (el, raise) => {
      if (!raise) return ownPopover && (ownPopover = false, el.matches(':popover-open') && el.hidePopover(), el.removeAttribute('popover'));
      ownPopover = typeof el.showPopover === 'function' && el.isConnected && !el.hasAttribute('popover');
      if (!ownPopover) return;
      el.setAttribute('popover', 'manual');
      try { el.showPopover(); } catch (err) { ownPopover = false; el.removeAttribute('popover'); console.warn('[Haven Desktop] Full screen could not use the top layer:', err); }
    };
    function enterFullscreen(el) {
      if (_fullscreenEl) exitFullscreen();
      _fullscreenEl = el;
      el.classList.add('haven-manual-fullscreen');
      topLayer(el, true);
      invoke('window_enter_fullscreen').catch(() => {});
      document.dispatchEvent(new Event('fullscreenchange'));
    }

    function exitFullscreen() {
      if (_fullscreenEl) {
        topLayer(_fullscreenEl, false);
        _fullscreenEl.classList.remove('haven-manual-fullscreen');
        _fullscreenEl = null;
      }
      invoke('window_leave_fullscreen').catch(() => {});
      document.dispatchEvent(new Event('fullscreenchange'));
    }

    Element.prototype.requestFullscreen = function () {
      enterFullscreen(this);
      return Promise.resolve();
    };
    if (Element.prototype.webkitRequestFullscreen) {
      Element.prototype.webkitRequestFullscreen = function () { enterFullscreen(this); };
    }
    Document.prototype.exitFullscreen = function () {
      exitFullscreen();
      return Promise.resolve();
    };
    Object.defineProperty(Document.prototype, 'fullscreenElement', {
      get() { return _fullscreenEl; }, configurable: true,
    });
    Object.defineProperty(Document.prototype, 'webkitFullscreenElement', {
      get() { return _fullscreenEl; }, configurable: true,
    });
    Object.defineProperty(Document.prototype, 'fullscreenEnabled', {
      get() { return true; }, configurable: true,
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && _fullscreenEl) {
        e.preventDefault();
        exitFullscreen();
      }
    }, true);
  })();

  // ── Helper to route queued files directly into the active Haven composer ──
  function queueFilesIntoActiveHavenComposer(files, targetEl) {
    const app = window.app;
    if (!app || !files || files.length === 0) return false;

    const threadPanel = document.getElementById('thread-panel');
    const isThreadOpen = !!(threadPanel && threadPanel.style.display !== 'none' && !threadPanel.classList.contains('hidden'));
    const isThreadTarget = !!(
      targetEl?.id === 'thread-input' ||
      targetEl?.id === 'thread-message-input' ||
      targetEl?.closest?.('#thread-panel') ||
      targetEl?.closest?.('.thread-input-area') ||
      (isThreadOpen && targetEl?.id !== 'message-input' && targetEl?.id !== 'search-input' && !!app._activeThreadParent)
    );

    // 1. Thread panel composer
    if (isThreadTarget && (typeof app._queueThreadFiles === 'function' || typeof app._queueThreadFile === 'function')) {
      if (typeof app._queueThreadFiles === 'function') {
        app._queueThreadFiles(files);
      } else {
        for (const f of files) app._queueThreadFile(f);
      }
      const thInput = document.getElementById('thread-input') || document.getElementById('thread-message-input');
      if (thInput) { try { thInput.focus(); } catch (_) {} }
      return true;
    }

    // 2. DM PiP composer
    const pipContainer = targetEl?.closest?.('#dm-pip-container') || targetEl?.closest?.('#dm-pip-panel');
    if (pipContainer) {
      const code = pipContainer.dataset?.channelCode;
      if (code && typeof app._queueImageForPiP === 'function') {
        for (const f of files) {
          if (f.type && f.type.startsWith('image/')) {
            app._queueImageForPiP(f, code);
          } else if (typeof app._uploadGeneralFile === 'function') {
            app._uploadGeneralFile(f, code);
          }
        }
        return true;
      }
    }

    // 3. Forum post modal
    const forumModal = targetEl?.closest?.('.forum-post-modal');
    if (forumModal && typeof app._forumUploadIntoBody === 'function') {
      const bodyInput = forumModal.querySelector('#forum-post-body');
      const code = app.currentChannel;
      if (bodyInput && code) {
        app._forumUploadIntoBody(files, bodyInput, code);
        return true;
      }
    }

    // 4. Main chat composer
    if (typeof app._queueComposerFiles === 'function') {
      app._queueComposerFiles(files);
      const input = document.getElementById('message-input');
      if (input) { try { input.focus(); } catch (_) {} }
      return true;
    } else if (typeof app._queueImage === 'function' || typeof app._queueGeneralFile === 'function') {
      for (const f of files) {
        if (f.type && f.type.startsWith('image/') && typeof app._queueImage === 'function') {
          app._queueImage(f);
        } else if (typeof app._queueGeneralFile === 'function') {
          app._queueGeneralFile(f);
        } else if (typeof app._queueImage === 'function') {
          app._queueImage(f);
        }
      }
      const input = document.getElementById('message-input');
      if (input) { try { input.focus(); } catch (_) {} }
      return true;
    }

    return false;
  }

  // ── Helper to insert text into input or document ──
  function insertTextIntoTarget(text, targetEl) {
    if (!text) return;
    const threadPanel = document.getElementById('thread-panel');
    const isThreadOpen = !!(threadPanel && threadPanel.style.display !== 'none' && !threadPanel.classList.contains('hidden'));
    const threadInput = document.getElementById('thread-input') || document.getElementById('thread-message-input');
    const mainInput = document.getElementById('message-input');

    let el = targetEl;
    if (!el || el === document.body || el === document.documentElement) {
      if (isThreadOpen && threadInput && window.app && window.app._activeThreadParent) {
        el = threadInput;
      } else {
        el = document.activeElement || mainInput;
      }
    }
    if (!el) el = mainInput;
    if (!el) return;

    if (typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const val = el.value || '';
      el.value = val.slice(0, start) + text + val.slice(end);
      el.selectionStart = el.selectionEnd = start + text.length;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    if (el.isContentEditable) {
      document.execCommand('insertText', false, text);
      return;
    }

    if (mainInput && mainInput !== el) {
      try { mainInput.focus(); } catch (_) {}
      insertTextIntoTarget(text, mainInput);
    }
  }

  // ── Thread attachment button injection & wiring ──────────
  function setupThreadUploadControls() {
    const threadInputArea = document.querySelector('.thread-input-area');
    if (!threadInputArea) return;

    let uploadBtn = document.getElementById('thread-upload-btn');
    let fileInput = document.getElementById('thread-file-input');

    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.id = 'thread-file-input';
      fileInput.multiple = true;
      fileInput.style.display = 'none';
      threadInputArea.appendChild(fileInput);
    }

    if (!uploadBtn) {
      uploadBtn = document.createElement('button');
      uploadBtn.id = 'thread-upload-btn';
      uploadBtn.className = 'pip-input-emoji-btn';
      uploadBtn.title = 'Upload File';
      uploadBtn.type = 'button';
      uploadBtn.setAttribute('aria-label', 'Upload File');
      uploadBtn.innerHTML = '<span class="tb-icon tb-icon-emoji" aria-hidden="true">📎</span><span class="tb-icon tb-icon-mono" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></span>';

      const emojiBtn = threadInputArea.querySelector('#thread-emoji-btn');
      if (emojiBtn) {
        threadInputArea.insertBefore(uploadBtn, emojiBtn);
      } else {
        const txt = threadInputArea.querySelector('#thread-input');
        if (txt) threadInputArea.insertBefore(uploadBtn, txt);
        else threadInputArea.appendChild(uploadBtn);
      }
    }

    if (!uploadBtn.__havenWired) {
      uploadBtn.__havenWired = true;
      uploadBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const fi = document.getElementById('thread-file-input');
        if (fi) fi.click();
      });
    }

    if (fileInput && !fileInput.__havenWired) {
      fileInput.__havenWired = true;
      fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files.length) {
          const files = Array.from(fileInput.files);
          queueFilesIntoActiveHavenComposer(files, document.getElementById('thread-input'));
          fileInput.value = '';
        }
      });
    }
  }

  // Hook into DOM to ensure thread upload button is present
  try {
    const threadBtnObserver = new MutationObserver(() => {
      setupThreadUploadControls();
    });
    const rootEl = document.documentElement || document;
    threadBtnObserver.observe(rootEl, { childList: true, subtree: true });
  } catch (_) {}
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupThreadUploadControls);
  } else {
    setupThreadUploadControls();
  }
  window.addEventListener('load', setupThreadUploadControls);
  window.addEventListener('click', (e) => {
    if (e.target?.closest?.('#thread-panel, .thread-btn, [data-thread-id]')) {
      setTimeout(setupThreadUploadControls, 50);
    }
  }, true);

  // ── Paste rescue for WebKitGTK (Files & Pictures) ─────────
  // 1. Files copied in Linux file managers (Nautilus, Dolphin, Thunar) reach
  //    WebKitGTK with text/uri-list: file:///path/to/archive.zip and no items of
  //    kind 'file'. Read the file bytes via the desktop host and queue them
  //    directly into the Haven composer.
  // 2. Bitmaps copied to clipboard (WebKit bug 218519, screenshot tools, Win+V / Klipper)
  //    reach WebKitGTK with an empty or non-file DataTransfer, sometimes accompanied
  //    by a suggested filename (e.g. Screenshot_...png) or dimensions as plain text.
  //    Read the picture via clipboard_read_image and queue it directly into the Haven composer.
  (function () {
    if (detectPlatform() !== 'linux' || /Chrome\//.test(navigator.userAgent)) return;
    let busy = false;
    document.addEventListener('paste', async (e) => {
      if (e.__havenReplay || busy) return;
      const dt = e.clipboardData;
      if (!dt) return;

      const target = e.target;
      const items = Array.from(dt.items || []);
      const realFiles = items
        .filter((i) => i.kind === 'file' && typeof i.getAsFile === 'function')
        .map(i => i.getAsFile())
        .filter(Boolean);

      // 1. If WebKit already gave us real File objects, route directly into active composer
      if (realFiles.length > 0) {
        if (target?.closest?.('textarea, input, [contenteditable]:not([contenteditable="false"])')) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        queueFilesIntoActiveHavenComposer(realFiles, target);
        return;
      }

      const uriList = dt.getData('text/uri-list') || '';
      const plain = (dt.getData('text/plain') || '').trim();
      const types = Array.from(dt.types || []);

      // Check if clipboard contains file URIs or local file paths from DOM DataTransfer
      let candidateUris = [];
      if (uriList) {
        candidateUris = uriList.split(/[\r\n]+/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
      } else if (plain.startsWith('file://')) {
        candidateUris = plain.split(/[\r\n]+/).map(s => s.trim()).filter(s => s.startsWith('file://'));
      } else if (plain.startsWith('/') && !plain.includes('\n') && /\.[a-zA-Z0-9]+$/.test(plain)) {
        candidateUris = [plain];
      }

      // Check whether this paste is a candidate for image/file rescue vs normal plain text
      const isCandidate =
        candidateUris.length > 0 ||
        plain === '' ||
        !types.includes('text/plain') ||
        /\.(png|jpe?g|webp|gif|bmp|svg|avif|ico|tiff|zip|tar|gz|7z|rar|pdf|mp3|wav|ogg|mp4|webm|mkv)$/i.test(plain) ||
        /^Screenshot_|^screenshot_/i.test(plain) ||
        /^[\u25ae\u25a0]|\s*\[image/i.test(plain);

      // If it's pure normal text (e.g. typing a message, pasting a sentence), let native text paste happen
      if (!isCandidate) return;

      // Prevent WebKit from dumping file URIs or screenshot filenames into the input synchronously
      e.preventDefault();

      busy = true;
      const guard = setTimeout(() => { busy = false; }, 10000);

      try {
        const files = [];

        // 1. If DOM gave us candidate URIs, try reading them via host command
        if (candidateUris.length > 0) {
          for (const uri of candidateUris) {
            try {
              const res = await invoke('read_file_for_upload', { path: uri });
              if (res && res.ok && res.dataBase64) {
                const bin = atob(res.dataBase64);
                const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
                files.push(new File([bytes], res.name, { type: res.mime }));
              }
            } catch (err) {
              console.warn('[haven-desktop] failed to read file for upload:', uri, err);
            }
          }
        }

        // 2. If no files retrieved from URIs, check if clipboard has a bitmap image
        // (WebKitGTK bug 218519, Spectacle, Flameshot, Klipper/Win+V screenshots)
        if (files.length === 0) {
          try {
            const res = await invoke('clipboard_read_image');
            if (res && res.ok && res.dataUrl) {
              const mime = res.mime || 'image/png';
              const bin = atob(res.dataUrl.slice(res.dataUrl.indexOf(',') + 1));
              const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
              let filename = res.filename;
              if (!filename) {
                if (/\.(png|jpe?g|webp|gif|bmp|svg|avif)$/i.test(plain) && !plain.includes('\n')) {
                  filename = plain.split(/[\/\\]/).pop();
                } else {
                  const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : mime === 'image/gif' ? 'gif' : 'png';
                  filename = 'pasted-image.' + ext;
                }
              }
              files.push(new File([bytes], filename, { type: mime }));
            }
          } catch (err) {
            console.warn('[haven-desktop] clipboard_read_image failed:', err);
          }
        }

        // 3. If still no files, query native clipboard for copied files
        // (WebKitGTK blocks file access and text/uri-list from DOM DataTransfer during paste events)
        if (files.length === 0) {
          try {
            const res = await invoke('clipboard_read_files');
            if (res && res.ok && Array.isArray(res.files) && res.files.length > 0) {
              for (const item of res.files) {
                if (item && item.dataBase64) {
                  const bin = atob(item.dataBase64);
                  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
                  files.push(new File([bytes], item.name, { type: item.mime }));
                }
              }
            }
          } catch (err) {
            console.warn('[haven-desktop] clipboard_read_files failed:', err);
          }
        }

        // 4. If files or screenshot were found, queue them directly into Haven
        if (files.length > 0) {
          const queued = queueFilesIntoActiveHavenComposer(files, target);
          if (!queued) {
            const replay = new DataTransfer();
            for (const f of files) replay.items.add(f);
            const ev = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: replay });
            ev.__havenReplay = true;
            (target || document.activeElement || document.getElementById('message-input') || document.body).dispatchEvent(ev);
          }
          return;
        }

        // 5. Fallback: if candidate check triggered but no file/image was found, insert plain text if present
        if (plain) {
          insertTextIntoTarget(plain, target);
        }
      } catch (err) {
        console.warn('[haven-desktop] paste rescue failed:', err);
        if (plain) {
          insertTextIntoTarget(plain, target);
        }
      } finally {
        clearTimeout(guard);
        busy = false;
      }
    }, true);
  })();

  // ── Drag & drop rescue for WebKitGTK ───────────────────────
  // Route any files dropped anywhere on the window (composer, chat history, or
  // background) into Haven's queueFilesIntoActiveHavenComposer and prevent WebKit
  // from navigating to the file URI or inserting text.
  window.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      document.getElementById('message-area')?.classList.add('drag-over');
    }
  }, true);

  window.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget) {
      document.getElementById('message-area')?.classList.remove('drag-over');
    }
  }, true);

  window.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files?.length) {
      if (e.target && e.target.closest && e.target.closest('#forum-new-modal, #dm-pip-panel, #import-dropzone')) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      document.getElementById('message-area')?.classList.remove('drag-over');
      const files = Array.from(e.dataTransfer.files);
      queueFilesIntoActiveHavenComposer(files, e.target);
    }
  }, true);

  const pttState = () => {
    const app = window.app || null, voice = app && app.voice;
    if (voice && typeof voice.isMuted === 'boolean') return { app, isMuted: typeof app._micUserMuted === 'function' ? !!app._micUserMuted() : voice.isMuted, inVoice: !!voice.inVoice };
    const buttons = [document.getElementById('voice-mute-btn'), document.getElementById('voice-mute-btn-header')].filter(Boolean);
    if (!buttons.length) return null;
    const shown = buttons.find((b) => b.style?.display !== 'none'), btn = shown || buttons[0], pressed = btn.getAttribute('aria-pressed');
    return { app, btn, inVoice: !!shown, isMuted: pressed === 'true' || pressed === 'false' ? pressed === 'true' : btn.classList.contains('muted') || btn.classList.contains('is-muted') };
  };
  const pttFlip = (s) => { try { if (typeof s.app?._toggleMute === 'function') return s.app._toggleMute(); } catch (err) { console.warn('[PTT] _toggleMute threw:', err); } (s.btn || document.getElementById('voice-mute-btn'))?.click(); };
  const pttUsable = (s, what) => !s ? (console.log(`[PTT] ${what}: no voice state on the page yet, ignored`), false) : s.inVoice === false ? (console.log(`[PTT] ${what}: not in voice, ignored`), false) : true;
  function pttSetTalking(shouldTalk, via = 'key') {
    const s = pttState(), what = `${via} ${shouldTalk ? 'down' : 'up'}`;
    if (!pttUsable(s, what)) return;
    if (ptmHeld) return (ptmLive = shouldTalk, console.log(`[PTT] ${what}: push to mute is held, the mic stays muted`));
    const flip = shouldTalk ? s.isMuted : !s.isMuted;
    console.log(`[PTT] ${what}: muted=${s.isMuted}, ${flip ? 'toggling' : 'no change'}`);
    if (flip) pttFlip(s);
  }
  let pttLastToggle = 0;
  function pttToggleOnce(via) {
    const now = Date.now();
    if (now - pttLastToggle < 250) return;
    pttLastToggle = now;
    const s = pttState();
    if (!pttUsable(s, `${via} toggle`)) return;
    if (ptmHeld) return (ptmLive = !ptmLive, console.log(`[PTT] ${via} toggle: push to mute is held, the mic stays muted`));
    pttFlip(s);
  }
  let ptmHeld = false, ptmLive = false;
  function ptmSetHeld(held, via = 'key') {
    const s = pttState(), what = `${via} ${held ? 'down' : 'up'}`;
    if (!s) return console.log(`[PTM] ${what}: no voice state on the page yet, ignored`);
    if (typeof s.app?._pushToMute === 'function') {
      console.log(`[PTM] ${what}: inVoice=${s.inVoice}`);
      try { s.app._pushToMute(held); } catch (err) { console.warn('[PTM] _pushToMute threw:', err); }
      return;
    }
    if (held && (ptmHeld || s.inVoice === false)) return ptmHeld || console.log(`[PTM] ${what}: not in voice, ignored`);
    if (!held && !ptmHeld) return;
    const flip = held ? !s.isMuted : ptmLive && s.isMuted && s.inVoice !== false;
    [ptmHeld, ptmLive] = held ? [true, !s.isMuted] : [false, false];
    console.log(`[PTM] ${what}: muted=${s.isMuted}, ${flip ? (held ? 'muting' : 'unmuting') : 'no change'}`);
    if (flip) pttFlip(s);
  }
  const PTT_DOM_KEYS = { Space: ' ', Plus: '+', Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight', Return: 'Enter', Escape: 'Escape', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', Insert: 'Insert', CapsLock: 'CapsLock', NumLock: 'NumLock', ScrollLock: 'ScrollLock', PrintScreen: 'PrintScreen', Pause: 'Pause', num0: '0', num1: '1', num2: '2', num3: '3', num4: '4', num5: '5', num6: '6', num7: '7', num8: '8', num9: '9', numadd: '+', numsub: '-', nummult: '*', numdiv: '/', numdec: '.', numenter: 'Enter' };
  const PTT_LONE_MODS = { CommandOrControl: ['control', 'meta'], CmdOrCtrl: ['control', 'meta'], Control: ['control'], Ctrl: ['control'], Meta: ['meta'], Cmd: ['meta'], Super: ['meta'], Alt: ['alt'], AltGr: ['altgraph', 'alt'], Shift: ['shift'] };
  let pttBinding = null, pttToggleMode = false, pttDown = false, ptmBinding = null, ptmDown = false;
  const parsePtt = (accel) => {
    const mouse = /^Mouse(\d+)$/i.exec(accel || '');
    if (mouse) {
      const n = parseInt(mouse[1], 10);
      const btn = n === 1 ? 0 : n === 2 ? 2 : n === 3 ? 1 : n - 1;
      return { mouseButton: btn };
    }
    const parts = String(accel || '').split('+').map((p) => p.trim()).filter(Boolean), key = parts.pop(), mods = { ctrl: false, meta: false, alt: false, shift: false };
    if (!key) return null;
    for (const p of parts) {
      if (['CommandOrControl', 'CmdOrCtrl', 'Control', 'Ctrl'].includes(p)) mods.ctrl = true;
      else if (['Meta', 'Cmd', 'Command', 'Super'].includes(p)) mods.meta = true;
      else if (p === 'Alt' || p === 'Option' || p === 'AltGr') mods.alt = true;
      else if (p === 'Shift') mods.shift = true;
      else return null;
    }
    const lone = PTT_LONE_MODS[key];
    return { mods, lone: !!lone, keys: lone || [String(PTT_DOM_KEYS[key] || key).toLowerCase()] };
  };
  const pttKeyMatches = (e, b, isDown) => !!b && b.mouseButton == null && b.keys.includes(String(e.key || '').toLowerCase()) && (!isDown || b.lone || ((!b.mods.ctrl || e.ctrlKey) && (!b.mods.meta || e.metaKey) && (!b.mods.alt || e.altKey) && (!b.mods.shift || e.shiftKey)));
  const refreshPttBinding = () => invoke('shortcuts_get').then((cfg) => {
    pttToggleMode = !!cfg && cfg.pttMode === 'toggle';
    pttBinding = cfg && cfg.ptt ? parsePtt(cfg.ptt) : null;
    if (!pttBinding && pttDown) { pttDown = false; pttSetTalking(false); }
    ptmBinding = cfg && cfg.ptm ? parsePtt(cfg.ptm) : null;
    if (!ptmBinding && ptmDown) { ptmDown = false; ptmSetHeld(false); }
  }).catch((err) => { console.warn('[PTT] could not read the shortcut bindings:', err); pttBinding = ptmBinding = null; });
  const pttPress = (match) => { if (!match) return; if (pttToggleMode) return pttToggleOnce('page'); if (pttDown) return; pttDown = true; pttSetTalking(true); };
  const pttRelease = (match) => { if (!match || !pttDown || pttToggleMode) return; pttDown = false; pttSetTalking(false); };
  const ptmEdge = (match, held) => { if (match && ptmDown !== held) { ptmDown = held; ptmSetHeld(held); } };
  const onButton = (b, e) => b?.mouseButton != null && e.button === b.mouseButton;
  window.addEventListener('keydown', (e) => { ptmEdge(!e.repeat && pttKeyMatches(e, ptmBinding, true), true); pttPress(!e.repeat && pttKeyMatches(e, pttBinding, true)); }, true);
  window.addEventListener('keyup', (e) => { ptmEdge(pttKeyMatches(e, ptmBinding, false), false); pttRelease(pttKeyMatches(e, pttBinding, false)); }, true);
  window.addEventListener('mousedown', (e) => { ptmEdge(onButton(ptmBinding, e), true); pttPress(onButton(pttBinding, e)); }, true);
  window.addEventListener('mouseup', (e) => { ptmEdge(onButton(ptmBinding, e), false); pttRelease(onButton(pttBinding, e)); }, true);
  window.addEventListener('DOMContentLoaded', refreshPttBinding);
  listen('shortcuts:changed', refreshPttBinding);
  listen('voice:mute-toggle', () => { if (pttState()?.inVoice) document.getElementById('voice-mute-btn')?.click(); });
  listen('voice:deafen-toggle', () => { if (pttState()?.inVoice) document.getElementById('voice-deafen-btn')?.click(); });
  listen('voice:ptt-toggle', () => pttToggleOnce('shortcut'));
  listen('voice:ptt-down', () => pttSetTalking(true, 'shortcut'));
  listen('voice:ptt-up', () => pttSetTalking(false, 'shortcut'));
  listen('voice:ptm-down', () => ptmSetHeld(true, 'shortcut'));
  listen('voice:ptm-up', () => ptmSetHeld(false, 'shortcut'));
  document.addEventListener('haven:music-media-keys', (e) => invoke('music_media_keys', { wanted: e?.detail?.wanted === true }).catch((err) => console.warn('[MediaKeys] could not ask for the media keys:', err)));
  listen('music:media-key', (action) => {
    const app = window.app;
    if (!['playpause', 'nexttrack', 'previoustrack'].includes(action)) return;
    if (typeof app?._musicMediaKey !== 'function') return console.log(`[MediaKeys] ${action}: the page has no shared player controls, ignored`);
    if (!app._musicMediaKey(action)) console.log(`[MediaKeys] ${action}: nothing to do (no track, or not allowed)`);
  });
  (function updateBanner() {
    if (window.opener) return;
    let bar = null, labels = {};
    const say = (key, values = {}) => Object.entries(values).reduce((text, [k, v]) => text.replaceAll(`{${k}}`, String(v)), labels[key] || t(key, values));
    const remove = () => { bar?.remove(); bar = null; };
    const show = (key, values, buttonKey, onClick) => {
      remove();
      const el = bar = document.createElement('div');
      el.id = 'haven-update-banner';
      el.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:999998;background:linear-gradient(135deg,#6b4fdb,#8b6ce7);color:#fff;display:flex;align-items:center;justify-content:center;gap:12px;padding:8px 16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.3);';
      const msg = Object.assign(document.createElement('span'), { id: 'haven-update-msg', textContent: say(key, values) });
      const btn = Object.assign(document.createElement('button'), { id: 'haven-update-btn', textContent: say(buttonKey), onclick: onClick });
      btn.style.cssText = 'background:#fff;color:#6b4fdb;border:none;border-radius:4px;padding:4px 14px;font-weight:600;cursor:pointer;font-size:12px;';
      const close = Object.assign(document.createElement('button'), { textContent: '\u2715', title: say('close'), onclick: () => { remove(); invoke('update_dismiss').catch(() => {}); } });
      close.style.cssText = 'background:none;border:none;color:rgba(255,255,255,.7);cursor:pointer;font-size:16px;padding:0 4px;margin-left:4px;';
      el.append(msg, btn, close);
      document.body ? document.body.prepend(el) : document.addEventListener('DOMContentLoaded', () => bar === el && document.body.prepend(el), { once: true });
    };
    const message = (key, values) => { const m = document.getElementById('haven-update-msg'); if (m) m.textContent = say(key, values); };
    const showDownloaded = () => show('downloaded', {}, 'restartNow', () => invoke('update_install').catch(() => {}));
    const showAvailable = (version) => show('available', { version }, 'now', async () => {
      const b = document.getElementById('haven-update-btn');
      if (b) b.disabled = true;
      message('downloading');
      const res = await invoke('update_download').catch((err) => ({ error: String(err) }));
      if (res?.errorKey) message(res.errorKey, { error: res.error || '' });
      else if (res?.error) message('failed', { error: res.error });
    });
    const loaded = invoke('update_state').catch((err) => { console.warn('[AutoUpdate] could not read the update state:', err); return null; }).then((r) => { labels = r?.labels || {}; return r; });
    const later = (fn) => (p) => loaded.then(() => fn(p));
    listen('update:available', later((p) => showAvailable(p?.version || '')));
    listen('update:download-progress', later((p) => message('downloadingProgress', { percent: p?.percent ?? 0 })));
    listen('update:downloaded', later(showDownloaded));
    listen('update:error', later((p) => message('error', { error: p?.message || '' })));
    loaded.then((r) => { if (!bar && r?.state) r.state.status === 'downloaded' ? showDownloaded() : showAvailable(r.state.version); });
  })();
  function installGetDisplayMediaOverride() {
    if (!navigator.mediaDevices?.getDisplayMedia) { setTimeout(installGetDisplayMediaOverride, 100); return; }
    const orig = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getDisplayMedia = async function (constraints) {
      if (_displayMediaPending) throw new DOMException('Screen share selection already in progress', 'InvalidStateError');
      _displayMediaPending = true;
      const shareId = ++_activeShareId;
      let captureId = 0;
      try {
        _lastNativeStatus = null;
        teardownAudioPipeline();
        const codecs = window.RTCRtpSender?.getCapabilities?.('video')?.codecs || [];
        const pick = await invoke('share_picker_open', { codecs: codecs.map((c) => ({ mimeType: c.mimeType || '', sdpFmtpLine: c.sdpFmtpLine || '' })) });
        if (!pick || !pick.ok) throw new DOMException('Screen share cancelled', 'NotAllowedError');
        captureId = pick.captureId || 0;
        _activeAudioCaptureId = captureId;
        if (pick.audio && !(await buildAudioPipeline())) { teardownAudioPipeline(captureId); pick.audio = false; captureId = 0; }
        _capturedAudioPid = pick.audio ? 'native' : null;
        let stream;
        try { stream = await orig(Object.assign({}, constraints || {}, { audio: false })); } catch (e) { if (pick.audio) teardownAudioPipeline(captureId); throw e; }
        if (_capturedAudioPid) {
          const start = Date.now();
          while (Date.now() - start < 8000) {
            if (_audioPacketsReceived > 0 || (_lastNativeStatus && _lastNativeStatus.kind === 'failed')) break;
            await new Promise((r) => setTimeout(r, 100));
          }
          if (_audioPacketsReceived > 0 && window._havenAppAudioTrack) {
            stream.getAudioTracks().forEach((tk) => { try { stream.removeTrack(tk); tk.stop(); } catch {} });
            stream.addTrack(window._havenAppAudioTrack);
          } else {
            stream.getAudioTracks().forEach((tk) => { try { stream.removeTrack(tk); tk.stop(); } catch {} });
            teardownAudioPipeline(captureId);
          }
        } else if (window._havenAppAudioTrack) {
          teardownAudioPipeline();
        }
        const encCfg = await invoke('video_get_encoder_config').catch(() => _videoEncoderConfig);
        _videoEncoderConfig = { ...encCfg, preference: normEncPref(encCfg?.preference), hardwareAvailable: encCfg?.hardwareAvailable === true };
        stream.getVideoTracks().forEach((tk, idx) => {
          _displayVideoTracks.add(tk);
          if (idx === 0) _activeDisplayVideoTrack = tk;
          tk.addEventListener('ended', () => {
            if (_activeShareId !== shareId || _activeDisplayVideoTrack !== tk) return;
            teardownAudioPipeline(captureId);
            clearVideoEncoderStatus();
            _activeDisplayVideoTrack = null;
            _activeShareId = 0;
          });
        });
        return stream;
      } finally {
        _displayMediaPending = false;
      }
    };
  }
  function normalizeServerUrl(input) {
    let value = String(input || '').trim();
    if (!value) return '';
    if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
    try {
      const parsed = new URL(value);
      parsed.hash = '';
      parsed.search = '';
      let pathname = parsed.pathname || '/';
      pathname = pathname.replace(/\/+$/, '') || '/';
      pathname = pathname.replace(/\/app(?:\.html)?$/i, '') || '/';
      pathname = pathname.replace(/\/+$/, '') || '/';
      return pathname === '/' ? parsed.origin : parsed.origin + pathname;
    } catch { return value.replace(/\/+$/, ''); }
  }
  window.addEventListener('DOMContentLoaded', () => {
    try { localStorage.removeItem('haven_voice_channel'); } catch {}
    installGetDisplayMediaOverride();
    const css = document.createElement('style');
    css.textContent = `
      #haven-switch-server-btn{position:fixed;bottom:32px;left:50%;transform:translateX(-50%);z-index:9998;padding:8px 24px;
        background:var(--bg-card,#1a1a2e);border:1px solid var(--border,#444);border-radius:8px;color:var(--text-secondary,#aaa);
        font-size:13px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3)}
      #haven-switch-server-btn:hover{background:var(--bg-hover,rgba(255,255,255,.08));color:var(--text-primary,#fff);border-color:var(--accent,#6b4fdb)}
      #haven-server-picker-overlay{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:99999;display:flex;align-items:center;justify-content:center}
      #haven-server-picker{background:var(--bg-card,#1a1a2e);border:1px solid var(--border,#444);border-radius:12px;padding:24px;width:400px;max-width:90vw;max-height:80vh;overflow-y:auto;box-shadow:0 8px 32px rgba(0,0,0,.5)}
      #haven-server-picker h3{margin:0 0 16px;color:var(--text-primary,#fff);font-size:18px;text-align:center}
      .hsp-form{display:flex;gap:8px}
      .hsp-form input{flex:1;padding:8px 12px;border-radius:6px;border:1px solid var(--border,#444);background:var(--bg-primary,#0d0d1a);color:var(--text-primary,#fff);font-size:13px}
      .hsp-form button{padding:8px 16px;border-radius:6px;border:none;background:var(--accent,#6b4fdb);color:#fff;font-size:13px;cursor:pointer}
      .hsp-error{color:#ef4444;font-size:12px;margin-top:8px;text-align:center}
      .hsp-divider-label{color:var(--text-muted,#666);font-size:11px;text-transform:uppercase;margin:16px 0 8px;padding-bottom:4px;border-bottom:1px solid var(--border,#333)}
      .hsp-server-item{display:flex;align-items:center;padding:8px 10px;border-radius:6px;cursor:pointer}
      .hsp-server-item:hover{background:var(--bg-hover,rgba(255,255,255,.05))}
      .hsp-server-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
      .hsp-server-name{color:var(--text-primary,#fff);font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .hsp-server-url-label{color:var(--text-muted,#666);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .hsp-remove-btn{background:transparent;border:none;color:var(--text-muted,#666);font-size:18px;cursor:pointer;padding:4px 8px}
      .hsp-cancel{display:block;width:100%;margin-top:16px;padding:8px;background:transparent;border:1px solid var(--border,#444);border-radius:6px;color:var(--text-secondary,#aaa);font-size:13px;cursor:pointer}
    `;
    document.head.appendChild(css);
    const currentUrl = normalizeServerUrl(window.location.href);
    fetch('/api/public-config').then((r) => r.json()).then((d) => d?.server_title || null).catch(() => null).then((nm) => nm || fetch('/api/health').then((r) => r.json()).then((d) => d?.name || d?.serverName || null).catch(() => null)).then((nm) => { if (nm && String(nm).trim() !== 'Haven') invoke('server_history_update_name', { url: currentUrl, name: nm }).catch(() => {}); });
    const hasAuth = !!(document.querySelector('.auth-page') || document.querySelector('.auth-container'));
    let switchBtn = null;
    if (hasAuth) {
      switchBtn = document.createElement('button');
      switchBtn.id = 'haven-switch-server-btn';
      switchBtn.textContent = '\u2b21 ' + t('serverPicker.title');
      document.body.appendChild(switchBtn);
    }
    const overlay = document.createElement('div');
    overlay.id = 'haven-server-picker-overlay';
    overlay.style.display = 'none';
    overlay.innerHTML = `
      <div id="haven-server-picker">
        <h3 id="hsp-title"></h3>
        <div class="hsp-form">
          <input type="text" id="hsp-url-input" placeholder="https://haven.example.com" spellcheck="false" autocomplete="off">
          <button id="hsp-connect-btn"></button>
        </div>
        <div id="hsp-error" class="hsp-error" style="display:none"></div>
        <div id="hsp-recent-section" style="display:none">
          <div class="hsp-divider-label" id="hsp-recent-label"></div>
          <div id="hsp-recent-list"></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:16px;">
          <button id="hsp-cancel-btn" class="hsp-cancel" style="margin-top:0;flex:1"></button>
          <button id="hsp-welcome-btn" class="hsp-cancel" style="margin-top:0;flex:1"></button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const urlInput = document.getElementById('hsp-url-input');
    const connectBtn = document.getElementById('hsp-connect-btn');
    const errorEl = document.getElementById('hsp-error');
    const applyPickerI18n = () => {
      if (switchBtn) switchBtn.textContent = '\u2b21 ' + t('serverPicker.title');
      setI18nText(document.getElementById('hsp-title'), 'serverPicker.title');
      if (!connectBtn.disabled) setI18nText(connectBtn, 'welcome.connect');
      setI18nText(document.getElementById('hsp-recent-label'), 'serverPicker.recent');
      setI18nText(document.getElementById('hsp-cancel-btn'), 'dialog.cancel');
      setI18nText(document.getElementById('hsp-welcome-btn'), 'serverPicker.welcomeScreen');
      setI18nText(document.getElementById('hdl-status-text'), 'splash.loading');
    };
    applyPickerI18n();
    _i18nHooks.push(applyPickerI18n);
    async function loadRecentServers() {
      const history = await invoke('server_history_get').catch(() => []);
      const recentSection = document.getElementById('hsp-recent-section');
      const recentList = document.getElementById('hsp-recent-list');
      const filtered = (history || []).filter((h) => normalizeServerUrl(h.url) !== currentUrl);
      if (!filtered.length) {
        recentSection.style.display = 'none';
        return;
      }
      recentSection.style.display = 'block';
      recentList.innerHTML = '';
      filtered.sort((a, b) => (b.lastConnected || 0) - (a.lastConnected || 0));
      filtered.forEach((entry) => {
        const item = document.createElement('div');
        item.className = 'hsp-server-item';
        const info = document.createElement('div');
        info.className = 'hsp-server-info';
        let displayName;
        try {
          displayName = (entry.name && entry.name !== entry.url) ? entry.name : new URL(entry.url).hostname;
        } catch {
          displayName = entry.url;
        }
        const nameSpan = document.createElement('span');
        nameSpan.className = 'hsp-server-name';
        nameSpan.textContent = displayName;
        const urlSpan = document.createElement('span');
        urlSpan.className = 'hsp-server-url-label';
        urlSpan.textContent = entry.url;
        info.appendChild(nameSpan);
        info.appendChild(urlSpan);
        info.onclick = () => invoke('nav_change_primary_server', { serverUrl: entry.url, action: listAction({ user: true }) });
        const removeBtn = document.createElement('button');
        removeBtn.className = 'hsp-remove-btn';
        removeBtn.textContent = '\u00d7';
        removeBtn.title = t('serverPicker.removeHistory');
        removeBtn.onclick = async (e) => {
          e.stopPropagation();
          await invoke('server_history_remove', { url: entry.url, action: listAction({ user: true }) });
          await loadRecentServers();
        };
        item.appendChild(info);
        item.appendChild(removeBtn);
        recentList.appendChild(item);
      });
    }
    const openPicker = async () => {
      overlay.style.display = 'flex';
      urlInput.value = '';
      errorEl.style.display = 'none';
      urlInput.focus();
      await loadRecentServers();
    };
    if (switchBtn) switchBtn.onclick = openPicker;
    if (hasAuth) {
      window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'S' || e.key === 's')) {
          e.preventDefault();
          openPicker();
        }
      });
    }
    document.getElementById('hsp-cancel-btn').onclick = () => { overlay.style.display = 'none'; };
    document.getElementById('hsp-welcome-btn').onclick = () => {
      overlay.style.display = 'none';
      invoke('nav_back_to_welcome').catch(() => {});
    };
    overlay.onclick = (e) => { if (e.target === overlay) overlay.style.display = 'none'; };
    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !connectBtn.disabled) connectBtn.click();
    });
    connectBtn.onclick = async () => {
      let url = urlInput.value.trim();
      errorEl.style.display = 'none';
      if (!url) return;
      url = normalizeServerUrl(url);
      if (!url || !/^https?:\/\//i.test(url)) {
        errorEl.textContent = t('welcome.errorInvalidUrl');
        errorEl.style.display = 'block';
        return;
      }
      connectBtn.disabled = true;
      connectBtn.textContent = t('welcome.connecting');
      try {
        await invoke('server_check_begin', { url }).catch(() => {});
        let reachable = false;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const ctrl = new AbortController();
            const tid = setTimeout(() => ctrl.abort(), 7000);
            const r = await fetch(url.replace(/\/+$/, '') + '/api/health', { cache: 'no-store', signal: ctrl.signal });
            clearTimeout(tid);
            if (r.ok) { reachable = true; break; }
          } catch {}
          const trusted = await invoke('server_check_wait_for_trust').catch(() => false);
          if (!trusted) break;
        }
        if (!reachable) {
          errorEl.textContent = t('welcome.errorUnreachable');
          errorEl.style.display = 'block';
          return;
        }
        await invoke('nav_change_primary_server', { serverUrl: url, action: listAction({ user: true }) });
      } catch {
        errorEl.textContent = t('welcome.errorUnreachable');
        errorEl.style.display = 'block';
      } finally {
        connectBtn.disabled = false;
        connectBtn.textContent = t('welcome.connect');
      }
    };
  });

  console.log('[Haven Desktop] Tauri app-bridge ready');
})();
