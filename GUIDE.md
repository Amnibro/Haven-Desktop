# ⬡ Haven Desktop — User Guide

Welcome to **Haven Desktop**, the standalone desktop client for [Haven](https://github.com/ancsemi/Haven). Everything the browser version can do — plus per-app audio, device switching, and native notifications.

---

## 📋 What You Need

- **Windows 10** (build 19041+) or **Windows 11**, or **Linux** (with PulseAudio or PipeWire)
- A running Haven server to connect to — or Haven installed locally if you want to host

> **Don't have a server?** The desktop app can detect and start one for you automatically, or guide you through setting one up from scratch.

---

## 📥 Installing

### Windows

1. Download `Haven-Desktop-x64.zip` from the [Latest Release](https://github.com/Amnibro/Haven-Desktop/releases/latest)
2. Extract the archive and double-click `Haven.exe`
3. That's it. Pure native Vulkan client — no WebView2, no Chromium, no runtime installers needed.

### macOS (Apple Silicon)

1. Download `Haven-Desktop-arm64.dmg` from the [latest release](https://github.com/Amnibro/Haven-Desktop/releases/latest)
2. Open the disk image and drag **Haven** into **Applications**
3. Launch Haven from Launchpad, Applications, or Spotlight

The Mac build is a self-contained signed native Metal app with menu bar tray icon, notifications, Opus/VP8 media, and self-signed HTTPS support.

Linux builds come in two CPU flavors: x86_64 (`amd64`) and ARM64 (`arm64` / `aarch64`, for Raspberry Pi 4 and 5, Ampere servers and ARM laptops). Pick the file whose name ends in your CPU: `_amd64` or `_x86_64` for Intel and AMD, `_arm64` or `_aarch64` for ARM. `uname -m` prints `x86_64` or `aarch64`. Both x86_64 and ARM64 packages bundle portable SDL3 and run on glibc 2.34+ (Ubuntu 22.04, Debian 12, Raspberry Pi OS Bookworm, Arch, Fedora, or newer).

### Linux (AppImage)

```bash
chmod +x Haven*.AppImage
./Haven*.AppImage
```

Or just double-click in most desktop environments. No installation needed — AppImages are portable.

Builds after 1.4.28 run without libfuse2, which distributions such as Fedora and Ubuntu 24.04 no longer ship. If an older build says it requires FUSE, start it with `./Haven*.AppImage --appimage-extract-and-run` instead.

### Linux (.deb)

```bash
sudo dpkg -i haven*.deb
```

Or double-click the `.deb` to install via your system's package manager. Haven appears in your application menu under **Network** / **Chat**.

### Linux (Arch, signed pacman repository)

```bash
curl -fsSL https://downloads.amni-scient.com/arch/amni-scient.asc | sudo pacman-key --add -
sudo pacman-key --lsign-key 9535881CC052B33C7D99C359C4C6ED5FBF6A6DBB
printf '\n[amni-scient]\nSigLevel = Required DatabaseRequired\nServer = https://downloads.amni-scient.com/arch/$arch\n' | sudo tee -a /etc/pacman.conf
sudo pacman -Syu haven-chat
```

x86_64 only for now. Haven then updates with the rest of the system through pacman. Details and the key fingerprint are in [`packaging/arch/README.md`](packaging/arch/README.md).

### Linux (Flatpak)

```bash
flatpak install --user Haven_*_$(uname -m).flatpak
flatpak run com.haven.desktop
```

The bundle uses the GNOME runtime from Flathub; add the Flathub remote first if your system doesn't have it (`flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo`). The Flatpak build doesn't update itself: install the newer bundle from the releases page when one comes out. **Host My Server** needs Node.js, which the sandbox can't reach, so use the AppImage or deb if you want to host from this machine.

---

## 🚀 First Launch

When you open Haven Desktop for the first time, you'll see a welcome screen with two options:

### Option 1 — Host My Server

Choose this if you run your own Haven server.

1. Click **Host My Server**
2. Haven searches common locations for a local Haven server (`server.js`)
3. If found, click **Start Server** — Haven starts it and connects automatically
4. If not found, click **Browse for server directory** to point Haven to it
5. Or click **Start Fresh Server Setup** to download and set up Haven from scratch

Haven detects your server in these locations (in order):
- The directory you used last time
- A sibling `Haven/` folder next to the desktop app
- `~/Haven`, `~/Desktop/Haven`, `~/Documents/Haven`

### Option 2 — Join a Server

Choose this if someone else is hosting.

1. Click **Join a Server**
2. Enter the server address (e.g. `https://haven.example.com` or `https://192.168.1.50:3000`)
3. Click **Connect**

> Haven auto-prefixes `https://` if you forget it. If the server uses a self-signed certificate (the default), Haven accepts it automatically for localhost connections.

### Remember My Choice

Check **"Remember my choice"** to skip the welcome screen on future launches. Haven will go straight to your server. You can reset this anytime from the system tray menu.

---

## ✨ Features Unique to Desktop

These features are **only** available in Haven Desktop — not in the browser version.

### 🔊 Per-Application Audio

Share the sound of a **single application** during screen share.

**How it works:**
1. Join a voice channel and click **Share Screen**
2. On Windows, macOS and X11, pick a screen or window from the pictures in the share dialog. On Wayland, your desktop asks for the screen or window after you press **Continue**
3. Under **Application Audio**, pick **No Audio**, **System Audio** (everything except Haven) or one app. Windows also offers **Audio from the shared window**
4. Click **Share** or **Continue**

**Technical details:**
- **Windows:** Records through WASAPI process loopback. Requires Windows 10 build 19041 or later (May 2020 Update)
- **Linux:** Records the app's own stream through PipeWire. Your speakers and other apps stay as they are
- **macOS:** Shares the picture without sound. The first share asks for the Screen Recording permission

> If sound cannot start, the share goes ahead without it and your tile says **No Audio**.

### 🎧 Audio Device Switching

Switch your microphone or speakers mid-call without leaving voice chat.

1. Click **Settings** while in a voice channel
2. Under **Audio Input**, select a different microphone
3. Under **Audio Output**, select different speakers or headphones
4. Changes take effect immediately — no need to rejoin voice

### 🔔 Desktop Notifications

Haven Desktop uses native OS-level notifications instead of browser notifications.

- Notifications appear in your taskbar / notification center
- Click a notification to bring Haven to the foreground
- Works even when Haven is minimized to the system tray

### 🎮 Activity From Other Apps

Games and music players that support rich presence (the kind that shows in Discord) can show as your activity in Haven.

- Turn it on under **Settings → Profile & activity → Show activity from apps on this computer**. It is off until you do, and Haven Desktop asks once for each server
- Only text is shared: the app name, details, and times. Nothing is looked up and no artwork is fetched
- Haven listens on the first free `discord-ipc-N` socket (a named pipe on Windows), so a running Discord is left alone
- Flatpak: the socket is created in `$XDG_RUNTIME_DIR/app/com.discordapp.Discord/`, where games already look for the Flatpak version of Discord. A game that only checks `$XDG_RUNTIME_DIR` itself needs a one-time link on the host: `ln -s app/com.discordapp.Discord/discord-ipc-0 "$XDG_RUNTIME_DIR/discord-ipc-0"`

### 🔽 Minimize to Tray

Closing Haven doesn't quit it — the app minimizes to your system tray. Click the tray icon to bring it back, or right-click for options:

- **Show Haven** — bring the window back
- **Move window to main screen** — bring the window back and center it on your main monitor, for when it sits on a monitor you can't see
- **Server Running / Stopped** — current server status
- **Quit Haven** — fully exit the app and stop any running server

---

## 🖥️ Screen Sharing

Screen sharing in Haven Desktop works the same as the browser version, with the addition of the custom picker and per-app audio.

1. In a voice channel, click **🖥️ Share Screen**
2. The picker overlay appears showing:
   - **Screens** — your full monitors
   - **Application Windows** — individual app windows
   - **Application Audio** — running apps you can isolate audio from
3. Select a video source, optionally select an audio app, and click **Share**
4. Multiple users can share simultaneously — each stream appears in a tiled grid

When the user whose audio is being captured stops their screen share, the per-app audio pipeline is automatically cleaned up.

---

## 🛠️ Server Management

If you chose **Host My Server**, Haven Desktop manages your server process for you.

### Auto-Detection

Haven looks for a `server.js` file alongside a `package.json` with `"name": "haven"`. It checks:
1. Your last-used server path
2. A `Haven/` folder next to the desktop app
3. `~/Haven`, `~/Desktop/Haven`, `~/Documents/Haven`

### Starting & Stopping

- The server starts automatically when you launch Haven (if you chose Host mode with Remember enabled)
- Haven picks an available port starting from 3000
- Server log output is shown in the welcome screen while starting
- The server stops automatically when you quit Haven from the tray

### HTTPS Detection

Haven Desktop detects whether your server starts with HTTPS or HTTP by watching the server's output for "HTTPS enabled". The protocol is chosen automatically — no manual configuration needed.

---

## ⌨️ Keyboard Shortcuts

All browser shortcuts work in the desktop app, plus:

| Key | Action |
|-----|--------|
| `Escape` | Close the screen-share picker |

All Haven shortcuts (Ctrl+F for search, Shift+Enter for new line, @ for mentions, etc.) work identically.

---

## 📂 Configuration & Data

### Desktop App Settings

Haven Desktop stores its server list, window size and preferences in one folder:

| OS | Location |
|----|----------|
| Windows | `%APPDATA%\Haven` |
| macOS | `~/Library/Application Support/Haven` |
| Linux | `~/.config/haven-native` |

The folder also holds sign-in tokens and encryption keys. Keep it private. `cache` and `web-cache` inside it are safe to delete.

### Haven Server Data

Your server data (messages, uploads, config) is stored separately in the Haven data directory — see the [Haven User Guide](https://github.com/ancsemi/Haven/blob/main/GUIDE.md#backing-up-your-data) for details.

---

## 🏗️ Building from Source

> **Most users don't need this.** Just download the installer above.

Haven Desktop is written in Gold and Helium. Build steps for Linux, Windows and macOS are in the [README](README.md#build). Packaging and release steps follow in the same file.

---

## 🆘 Troubleshooting

| Problem | Fix |
|---------|-----|
| Server not detected | Make sure the folder contains both `server.js` and `package.json` with `"name": "haven"`. Use **Browse** to point Haven to the right directory. |
| "node.exe not found" or server won't start | Node.js must be installed system-wide. Download from [nodejs.org](https://nodejs.org/) and restart. |
| Per-app audio not available | Windows needs build 19041 or later. Linux needs PipeWire. |
| Certificate error connecting to server | Haven Desktop auto-accepts self-signed certs for `localhost` / `127.0.0.1`. For remote servers, accept the cert in a browser first, or install a trusted cert on the server. |
| No sound from per-app capture | Make sure the target app is actually producing audio. Try selecting a different application. |
| App opens to blank screen | Check that the server is running and reachable at the configured URL. Try clearing settings by deleting the config file (see Configuration above). |
| Tray icon missing (Linux) | Some desktop environments need an app indicator extension. On GNOME, install `gnome-shell-extension-appindicator`. |

---

## 🏛️ Architecture

[ARCHITECTURE.md](ARCHITECTURE.md) maps the page engine, network code, feature modules, stored files and tests.

---

## 📝 License

Same license as Haven — AGPL-3.0. See [LICENSE](../Haven/LICENSE).

---

<p align="center">
  <b>⬡ Haven Desktop</b> — Private chat, reimagined for your desktop.
</p>
