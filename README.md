# Haven Desktop

Join your Haven server from Windows, Linux or macOS. The Helium client uses SDL3 with Vulkan or Metal for graphics and WebRTC for calls.

## Platforms

- **Linux x86_64**: `.AppImage`, `.deb`, `.tar.gz`, Flatpak, Arch/AUR (`haven-chat-bin`), and Amni OS
- **Linux ARM64 (`aarch64`)**: `.deb`, `.tar.gz` (Raspberry Pi 4/5, ARM laptops and servers; glibc 2.34+)
- **macOS 15 or newer on Apple Silicon (`arm64`)**: signed self-contained `Haven.app` / `Haven-Desktop-arm64.dmg` (Metal GPU)
- **Windows x64**: standalone static `Haven.exe` + `res/` in `Haven-Desktop-x64.zip` (Vulkan GPU, no runtime install required)

## Layout

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full module map.

- `native/src/*.gold` -> `native/src/*.he`: pure Helium native client (DOM/CSS/layout engine, Vulkan/Metal GPU renderer, Socket.IO & REST transport, E2E encrypted DMs, voice/video/screen share, tray, notifications, single-instance lock, server manager, plugins, and security tests `t_sec.he`).
- `native/plat/`: minimal platform C ABI shims for macOS (`haven_mac*.{h,c}`) and Windows (`haven_win*.{h,c}`).
- `res/dist/` & `res/i18n/`: onboarding/welcome markup and message catalogs (`en`, `pt-BR`).
- `tools/pack.gold` -> `tools/pack.he`: release archive packager & minisign signer.
- `tools/haven-release.gold` -> `tools/haven-release.he`: updater feed (`latest.json`), Amni OS, AUR, and pacman publisher.

## Desktop features

The native Helium client ships on Linux x86-64 and ARM64, Windows x64 and Apple silicon Macs.

- Follow threads, send encrypted direct messages, share a screen or join a voice or video call.
- On Linux, install FFmpeg with `ffmpeg` on PATH for video attachments. Haven requests up to 2 MiB for a visible preview. A play button remains available when the preview lacks frame data. Click the video to download it to a temporary file and play it inline with audio. Click again to pause or resume. Click the filename to save a copy.
- Channels are ready in about 1 second with a saved sign-in, down from about 3.2 with the original app. A busy channel takes about 205 MB of memory, down from about 600 MB. See [Speed and memory](ARCHITECTURE.md#speed-and-memory). Downloads are 5–11 MB, down from 106–140 MB.
- Native security hardening verified by `native/src/t_sec.he` (53/53 pass): constant-time/authenticated E2E key & file cleanup, path-traversal guards, URL/music host validation, bounded Ogg/GIF/CSS parsers, and shell injection protection.
- Camera calls can drive a 3D avatar from Google's Apache-2.0 [GNM v4](https://github.com/google/GNM) head suite (GLR-Small, the OpenXR expression mapper, and `gnm_openxr_head.npz`). Weights are cached locally and are not in git. See [docs/gnm-v4.md](docs/gnm-v4.md).

The retired Tauri 2.7.4 tree remains archived only on branch `legacy/tauri-2.7`.

## Build

### Linux (native x86_64)

```bash
cd native/src
for f in *.gold; do gold build "$f"; done
HC_LIB=<helium>/hc/lib <helium>/build/hcn build haven.he -o ../../haven-desktop
```

Run `./haven-desktop [--version] [url]`. Runtime libraries (`libSDL3.so.0`, `libfreetype.so.6`, `libharfbuzz.so.0`, `libfontconfig.so.1`, and optional `libopus.so.0`, `libvpx.so.*`, `libspeexdsp.so.1`) are loaded from `<exe dir>/lib/` first, then system library paths.

### Linux x86_64 review build

The review build uses a private copy of the Helium runtime. When Haven releases a buffer larger than 32 KiB, the runtime keeps its first 8 KiB available for reuse and returns the rest of its used pages to Linux. The helper checks the runtime source and stops if the expected allocator code has changed.

From the repository root, set `GOLD_HELIUM` to the pinned Helium release directory. Use the checked-in Helium sources or regenerate them with Gold first.

```bash
export GOLD_HC="$GOLD_HELIUM/build/hcn" HC_LIB="$GOLD_HELIUM/hc/lib"
stage=$(mktemp -d)
cp -a "$HC_LIB" "$stage/lib" &&
(cd tools && gold build haven-runtime.gold && "$GOLD_HC" build haven-runtime.he -o "$stage/haven-runtime") &&
"$stage/haven-runtime" "$HC_LIB/rt.he" "$stage/lib/rt.he" &&
(cd native/src && HC_LIB="$stage/lib" "$GOLD_HC" build haven.he -o ../../haven-desktop)
```

Remove the private staging directory after the build. The binary has no dependency on that directory.

### Cross-platform C builds (macOS / Windows / Linux ARM64)

```bash
HC_LIB=<helium>/hc/lib <helium>/build/hcn native/src/haven.he build/haven_native.c --static
```

- **macOS (`arm64`)**: set `MACOSX_DEPLOYMENT_TARGET=15.0`, link the `arm64_sequoia` Homebrew libraries and compile `haven_native.c` + `native/plat/haven_mac.c` with `-fwrapv -DHR_PROTO_libSDL3_so_0 -DHR_PROTO_libc_so_6 -Wno-int-conversion -Wno-incompatible-pointer-types -Wno-implicit-function-declaration -include native/plat/haven_mac_pre.h`. Link SDL3, FreeType, HarfBuzz, Opus, libvpx and SpeexDSP, the `ApplicationServices`, `Foundation`, `AppKit`, `ScreenCaptureKit`, `CoreMedia`, `CoreVideo` and `MediaPlayer` frameworks, and `-Wl,-undefined,dynamic_lookup` for functions other systems provide.
- **Windows (`x64`)**: cross-compile `haven_native.c` + `native/plat/haven_win.c` with `-include native/plat/haven_win_pre.h -mwindows` linking static SDL3, HarfBuzz, FreeType, Opus, libvpx, SpeexDSP, `ws2_32`, `advapi32`, `dwmapi`, `ntdll`, `mmdevapi`, and `runtimeobject`. Compile `native/plat/haven_win.rc` with `x86_64-w64-mingw32-windres` for the icon and version, and pass `@native/plat/haven_win.rsp` to the linker for functions only other systems provide.
- **Linux (`aarch64`)**: emit without `--static` and compile with `aarch64-linux-gnu-gcc -O2 -fwrapv -Wl,-rpath,'$ORIGIN/lib' -lm -ldl -lpthread -lrt`.

## Package and release

```bash
cd tools && gold build pack.gold && HC_LIB=<helium>/hc/lib <helium>/build/hcn build pack.he -o pack && cd ..
tools/pack                 # dist/haven-desktop-<version>-linux-x86_64.tar.gz
tools/pack update          # dist/haven-desktop-<version>-linux-x86_64-update.tar.gz
```

Options:

| Option | Meaning |
| --- | --- |
| `kind=` | `tar` (default), `update`, `deb`, `appimage`, `zip` for Windows or `app` for macOS |
| `arch=` | `x86_64` (default) or `aarch64` |
| `from=<dir>` | a folder with a finished build: `haven-desktop` with `lib/libSDL3.so.0`, `lib/libvpx.so.12` and `lib/libvpx.LICENSE`, `Haven.exe` and its libraries, or `Haven.app` |
| `out=<dir>` | output folder, default `dist` |
| `runtime=<file>` | AppImage runtime for the target architecture |
| `key=<file>` | minisign secret key; writes `<package>.sig` |

Build `libvpx.so.12` from libvpx 1.17.0 with `--enable-shared --disable-static --enable-pic --disable-vp9 --disable-examples --disable-tools --disable-docs --disable-unit-tests` on glibc 2.36 or older. The packer points the program at its own `lib` folder.

The version comes from `VERSION` in `native/src/dtop.gold`. `tools/haven-release feed` writes the signed update feed `latest.json` for all eight targets.
