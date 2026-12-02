(() => {
  if (window.__havenShim || typeof window.__havenPost !== 'function') return;
  const post = window.__havenPost;
  delete window.__havenPost;
  let seq = 0;
  const waiting = new Map(), subs = new Map(), callbacks = new Map();
  const settle = (id, ok, value) => { const w = waiting.get(id); if (!w) return; waiting.delete(id); ok ? w[0](value) : w[1](typeof value === 'string' ? value : JSON.stringify(value)); };
  const emit = (event, payload) => { const set = subs.get(event); if (set) for (const fn of [...set]) { try { fn({ event, payload, id: 0 }); } catch (e) { console.error(e); } } };
  const invoke = (cmd, args = {}) => new Promise((resolve, reject) => { const id = ++seq; waiting.set(id, [resolve, reject]); post(JSON.stringify({ id, cmd, args: args ?? {} })); });
  const listen = async (event, fn) => { if (!subs.has(event)) subs.set(event, new Set()); subs.get(event).add(fn); return () => subs.get(event)?.delete(fn); };
  const transformCallback = (fn, once = false) => { const id = ++seq; callbacks.set(id, (v) => { if (once) callbacks.delete(id); fn?.(v); }); return id; };
  const internalsInvoke = async (cmd, args = {}) => {
    if (cmd === 'plugin:event|listen') { const cb = callbacks.get(args.handler); const un = await listen(args.event, (e) => cb?.(e)); const id = ++seq; callbacks.set(-id, un); return id; }
    if (cmd === 'plugin:event|unlisten') { const un = callbacks.get(-args.eventId); un?.(); callbacks.delete(-args.eventId); return null; }
    if (cmd === 'plugin:event|emit') { emit(args.event, args.payload); return null; }
    if (cmd === 'plugin:window|start_dragging') return null;
    return invoke(cmd, args);
  };
  Object.defineProperty(window, '__havenShim', { value: Object.freeze({ settle, emit }), configurable: false });
  window.__TAURI__ = Object.freeze({ core: Object.freeze({ invoke }), event: Object.freeze({ listen, emit: async (e, p) => emit(e, p) }) });
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = Object.freeze({ unregisterListener: (_ev, id) => { const un = callbacks.get(-id); un?.(); callbacks.delete(-id); } });
  window.__TAURI_INTERNALS__ = Object.freeze({ invoke: internalsInvoke, transformCallback, unregisterCallback: (id) => callbacks.delete(id), convertFileSrc: (p) => p, metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main', windowLabel: 'main' } } });
})();
