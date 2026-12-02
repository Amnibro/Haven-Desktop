# Haven Desktop (Helium)

Haven's desktop shell: a Helium program that embeds CEF directly. CEF owns the message loop, the window is a CEF Views window (native Wayland where available), and the page talks to Helium over CEF process messages through a Tauri-compatible `invoke` shim.

## Layout

- `src/cef.gold` → `src/cef.he`: the CEF binding (settings, handlers, Views window, renderer preload, process-message bridge, URL requests).
- `src/desk.gold` → `src/desk.he`: the desktop layer (GTK, GLib main-loop hooks, D-Bus, tray, notifications, portals, PipeWire, Unix sockets, signature checks, archive install).
- `src/haven.gold` → `src/haven.he`: the app: settings store, server history, i18n, navigation guard, popup routing, connection-error page, media and permission grants, and the `invoke` commands.
- `tools/pack.gold` → `tools/pack.he`: release packaging.
- `res/shim.js`: Tauri-compatible `invoke`/`listen`, evaluated in every main frame before page scripts.
- `res/app-bridge.js`: the Haven desktop bridge, evaluated only on http(s) pages.
- `res/dist/`: the welcome, connection-error, splash and share-picker pages, loaded from `file://`.
- `res/i18n/`: message catalogs (en, pt-BR).

Settings live in `$XDG_DATA_HOME/com.haven.desktop/haven-desktop.json`, the same file the Tauri build used, so existing settings and server history carry over.

## Status

v3.0.0 replaces the Linux x86_64 Tauri/WebKitGTK build everywhere (`.deb`, `.AppImage`, `.flatpak`, `.tar.gz`, APT, Arch pacman, AUR `haven-chat-bin`, and Amni OS) with full upstream Electron 1.9.1 feature parity: settings, server history and multi-server view pool (up to 9 views), language (`en`, `pt-BR`), navigation guard, popup isolation, connection-error page, media and permission grants, native JS dialogs, spellcheck and media context menus, clipboard text and images, save image, start-on-login, start hidden (`--hidden`), `--user-data-dir`, minimize-to-tray, window controls and multi-monitor bounds clamping, single-instance relaunch, notifications over D-Bus with click-to-open, theme-tinted tray icon with unread dot, taskbar flash, self-signed cert trust with pin replacement and captive-portal/VPN detection, voice overlay with avatars and drag-to-move, passive XI2 hold-mode PTT/PTM + GlobalShortcuts portal + media keys, per-server mute, PipeWire per-app audio capture and screen picker, App Activity (MPRIS + Discord IPC), local server hosting with crash recovery, safe-graphics fallback, and signed in-app updates.

The previous Tauri 2.7.4 source tree (still used for macOS Universal, Windows x64, and Linux ARM64 downloads) is preserved on branch `legacy/tauri-2.7`.

Notes:

- In-app updates check `https://github.com/Amnibro/Haven-Desktop/releases/latest/download/latest.json` (`linux-x86_64` for AppImage, `linux-x86_64-helium` for tarball installs; `.deb`, Arch/AUR, and Flatpak update through their package managers).
- CEF reports certificate errors for main-frame loads only, so the pinned certificate is checked again after every page load.
- When the GPU process fails at startup, safe graphics first adds `--disable-gpu`, then on Wayland forces X11.
- The stock CEF build has no proprietary codecs (H.264, AAC).

## Build

```
cd src && gold build cef.gold && gold pack cef . main=cef.he && gold build desk.gold && gold pack desk . main=desk.he && gold build haven.gold && cd ..
HC_LIB=<helium>/hc/lib <helium>/build/hcn build src/haven.he -o haven-desktop -DGS_OS_STACK=1 -DGS_STACK_RESERVE=134217728
```

`GS_OS_STACK=1` keeps V8 on the OS stack in renderers. `GS_STACK_RESERVE` caps each growable array's address-space reservation at 128 MiB: Chromium limits sandboxed processes to 32 GiB of address space, and the 2 GiB default left renderers unable to create threads.

The Helium runtime must load externs from the executable's directory when the system loader cannot find them (`<exe dir>/<lib>`, then `<exe dir>/lib/<lib>`); bundled installs rely on this instead of `LD_LIBRARY_PATH`.

## Run

`./haven-desktop [--hidden] [url]`. CEF resources come from `$HAVEN_CEF_DIR`, `./cef`, or `~/.cache/hc/cef-152-linux64`; in a source checkout, `lib/` holds links to the CEF libraries.

The tray needs `libayatana-appindicator3` (or `libappindicator3`) and GTK 3 at run time; without them the app runs with no tray and closing the window quits.

## Package and release

```
cd tools && gold build pack.gold && HC_LIB=<helium>/hc/lib <helium>/build/hcn build pack.he -o pack && cd ..
tools/pack                 # full bundle with CEF: dist/haven-desktop-<version>-linux-x86_64.tar.gz
tools/pack update          # app only, for the updater: dist/haven-desktop-<version>-linux-x86_64-update.tar.gz
```

Options: `out=<dir>` (default `dist`), `cef=<dir>`, `base=<url>` (download base written to `latest.json`), `key=<minisign secret key>`. With `TAURI_SIGNING_PRIVATE_KEY` set, packages are signed with the Tauri signer, so the existing updater key verifies them. Each run writes `<package>.sig` and `latest.json`; upload the update package, its signature and `latest.json` to the `helium` release.

## Install

Extract the full bundle into a writable directory such as `~/.local/share/haven-desktop` and run `haven-desktop` once. It writes its own `.desktop` entry, then checks the feed shortly after start and every six hours. Updates replace the app and `res/` in place and keep CEF. Flatpak and package-manager installs skip the updater.
