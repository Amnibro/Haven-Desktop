# Haven Desktop (Helium Native)

Haven's pure native desktop client written in Gold/Helium on SDL3 GPU (Vulkan on Linux and Windows, Metal on macOS) with FreeType + HarfBuzz text shaping and native WebRTC media (Opus, VP8, SpeexDSP). Zero Tauri, zero CEF, zero Chromium, zero WebKitGTK, zero WebView2.

## Platforms

- **Linux x86_64**: `.AppImage`, `.deb`, `.tar.gz`, Flatpak, Arch/AUR (`haven-chat-bin`), and Amni OS
- **Linux ARM64 (`aarch64`)**: `.deb`, `.tar.gz` (Raspberry Pi 4/5, ARM laptops and servers; glibc 2.34+)
- **macOS Apple Silicon (`arm64`)**: signed self-contained `Haven.app` / `Haven-Desktop-arm64.dmg` (Metal GPU)
- **Windows x64**: standalone static `Haven.exe` + `res/` in `Haven-Desktop-x64.zip` (Vulkan GPU, no runtime install required)

## Layout

- `native/src/*.gold` -> `native/src/*.he`: pure Helium native client (DOM/CSS/layout engine, Vulkan/Metal GPU renderer, Socket.IO & REST transport, E2E encrypted DMs, voice/video/screen share, tray, notifications, single-instance lock, server manager, plugins, and security tests `t_sec.he`).
- `native/plat/`: minimal platform C ABI shims for macOS (`haven_mac*.{h,c}`) and Windows (`haven_win*.{h,c}`).
- `res/dist/` & `res/i18n/`: onboarding/welcome markup and message catalogs (`en`, `pt-BR`).
- `tools/pack.gold` -> `tools/pack.he`: release archive packager & minisign signer.
- `tools/haven-release.gold` -> `tools/haven-release.he`: updater feed (`latest.json`), Amni OS, AUR, and pacman publisher.

## Status

v3.1.0 replaces both Tauri 2.7 (`legacy/tauri-2.7`) and the Linux CEF shell (`v3.0.x`) entirely with the pure native Helium desktop client across Linux x86_64, Linux ARM64, macOS Apple Silicon, and Windows x64:

- Full desktop control parity across channels, threads, DMs, E2E encryption, voice/video calls, screen share, custom emojis/stickers, themes, plugins, moderation, server settings, tray icon, notifications, and multi-server switching.
- ~117 MB live GPU PSS on Linux Vulkan (~6x lower RAM than CEF) and 4–8 MB downloads across all platforms (down from 106–140 MB CEF archives).
- Native security hardening verified by `native/src/t_sec.he` (22/22 pass): constant-time/authenticated E2E key & file cleanup, path-traversal guards, URL/music host validation, bounded Ogg/GIF/CSS parsers, and shell injection protection.

The retired Tauri 2.7.4 tree remains archived only on branch `legacy/tauri-2.7`.

## Build

### Linux (native x86_64)

```bash
cd native/src
for f in *.gold; do gold build "$f"; done
HC_LIB=<helium>/hc/lib <helium>/build/hcn build haven.he -o ../../haven-desktop
```

Run `./haven-desktop [--version] [url]`. Runtime libraries (`libSDL3.so.0`, `libfreetype.so.6`, `libharfbuzz.so.0`, `libfontconfig.so.1`, and optional `libopus.so.0`, `libvpx.so.*`, `libspeexdsp.so.1`) are loaded from `<exe dir>/lib/` first, then system library paths.

### Cross-platform C builds (macOS / Windows / Linux ARM64)

```bash
HC_LIB=<helium>/hc/lib <helium>/build/hcn native/src/haven.he build/haven_native.c --static
```

- **macOS (`arm64`)**: compile `haven_native.c` + `native/plat/haven_mac.c` with `-include native/plat/haven_mac_pre.h` linking SDL3, FreeType, HarfBuzz, Opus, libvpx, and SpeexDSP.
- **Windows (`x64`)**: cross-compile `haven_native.c` + `native/plat/haven_win.c` with `-include native/plat/haven_win_pre.h -mwindows` linking static SDL3, HarfBuzz, FreeType, Opus, libvpx, SpeexDSP, `ws2_32`, and `advapi32`.
- **Linux (`aarch64`)**: emit without `--static` and compile with `aarch64-linux-gnu-gcc -O2 -fwrapv -Wl,-rpath,'$ORIGIN/lib' -lm -ldl -lpthread -lrt`.

## Package and release

```bash
cd tools && gold build pack.gold && HC_LIB=<helium>/hc/lib <helium>/build/hcn build pack.he -o pack && cd ..
tools/pack                 # dist/haven-desktop-<version>-linux-x86_64.tar.gz
tools/pack update          # dist/haven-desktop-<version>-linux-x86_64-update.tar.gz
```

Options: `out=<dir>` (default `dist`), `base=<url>`, `key=<minisign secret key>`. Each signed run writes `<package>.sig` and `latest.json`.
