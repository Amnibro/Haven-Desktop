# Haven Desktop Changelog

Tracks upstream [ancsemi/Haven-Desktop](https://github.com/ancsemi/Haven-Desktop). As of v3.1.0, Haven Desktop runs exclusively on the pure native Helium client across Linux x86_64, Linux ARM64, macOS Apple Silicon, and Windows x64 (replacing both Tauri and CEF). The retired Tauri 2.7.x tree is archived on branch `legacy/tauri-2.7`.

## v3.2.2 (2026-12-25)

- **Windows works from the first start.** 3.2.1 opened to a blank window on a new PC because Haven could not read its own files. The welcome screen, saved sign-in, settings, attachments and in-app updates now work, also with accented file names. Installs of 3.2.1 or earlier need this version downloaded once.
- **The player menu works.** The ⋮ button on videos and audio offers Download and Playback speed, from 0.25 to 2. Timelines and volume can be dragged. Controls sit where the web client puts them and a finished clip stays on its last picture.
- **Repeat clicks on player buttons register.** Pausing, resuming and muting without moving the pointer no longer misses.
- **Videos keep time.** A slow drawing step drops pictures so sound and picture stay together.
- **Long songs start at once** and no longer unpack into memory.
- **Smoother scrolling.** About 30 % more frames reach the screen, and older messages load before you reach the top.
- **Big pictures no longer hold up the page.** Large pictures are prepared to the side while you scroll. Damaged pictures are turned away before they are opened. The longest pause in the scrolling test fell from about 425 ms to about 180 ms.
- **Edits, reactions, deletes and older pages** redraw only the messages that changed. Revealed spoilers and open sections stay as you left them.
- **Less idle work and memory.** Countdown, notification and server checks rest when nothing needs them. Servers in the background no longer pile up events.
- **Pictures.** A picture link inside a sentence shows the picture, also on forum cards. A picture the server no longer has makes way for the initial instead of closing Haven at startup.
- **Jumping to a message** cancels older pages that are still loading. A jump to a thread reply lands on its parent.
- **Voice messages** stay with the channel they were started in.
- **The message box starts with one + button,** like the web client. A saved choice still wins.

## v3.2.1 (2026-12-25)

- **Group chats read their messages again.** Group keys are sealed the way the web client seals them, so members no longer wait for someone to share a key that was already sent.
- **Group chats open in the pop-out chat.** The window, header and member row match the web client.
- **Encryption keys stay with their account.** Several accounts on one computer each keep their own keys on the same server.
- **Window size and place are remembered** between launches.
- **Hover follows the pointer.** Message buttons appear on the message under the pointer after scrolling. They clear when the pointer leaves the window.
- **Scrolling keeps pace with your monitor.** Frames your screen cannot show are no longer drawn.
- **Reopening right after closing works.** Haven starts a fresh window instead of handing over to the copy that is still closing.
- **Voice messages and audio files** use the same player shape, spacing and icons as the web client.
- **Less memory.** Pictures are kept at the size chat shows them and load a sharp copy when opened large. Pictures, drawing layers and certificates that are no longer in use are released. Hidden parts of the page share one style and emoji data is shared.

## v3.2.0 (2026-12-24)

### Closer to the web client

- **Reply with a GIF or sticker.** The GIF buttons in threads and pop-out chats open the picker again. A GIF or sticker answers the message you chose, then the reply bar closes. The reply bar names pictures and files. Reply bars, quotes and channel banners show private nicknames and role colors.
- **Picture editors.** Crop an avatar, frame a banner, and crop, move, resize, rotate, fade or warp an avatar border with undo and a step history. Warped borders draw correctly on every avatar. New emoji can be cropped before upload.
- **Channel organizing.** Drag channels, categories, sub-channels and direct messages into place. Arrange mode keeps an order of your own. The organize windows have group order, a sort mode per group, tags with suggestions and a sub-channel view on double-click. Names sort in the browser's order.
- **Games.** The games button lists the games your server offers. Each opens in its own window, posts scores and shows as your activity while you play.
- **Activity from other apps.** Games and music players that support rich presence show as your activity. Turn it on under Settings → Profile & activity; Haven asks once per server. The switches for games and music appear under Share my activity. It keeps working after a crash left an old connection behind.
- **Member list and profile cards.** Rows show what people are playing or listening to, birthdays, custom status and role icons. Song progress moves while a card is open. Role dots appear when chosen in Appearance. Gradient and shimmering role names animate.
- **Server bar.** Drag servers into any order, this one included. The order syncs with your account.
- **Emoji, sticker and sound uploads.** Bulk uploads send several files together, skip files over the size limit and report how many arrived.
- **Sign-in page.** Login, registration, account recovery, two-step codes, forced password changes, ban appeals and guest access use the web client's layout, themes and language picker. Invites, robot checks, single sign-on, linked servers, avatar upload, terms and server branding are included. Known servers are suggested on the first click. The temporary browser profile used for single sign-on is deleted once you are in.
- **Forums, threads, search and pins.** Rebuilt to match the original, including message selection, reply banner jumps and reactions inside threads. Lines wrap where Chrome wraps them. Channel links in messages open the channel.
- **Direct messages.** Read receipts, friend preferences, pop-out chats and the conversation list follow the web client. Encryption dialogs cover key checks, recovery and passphrase changes. Message on a member opens the pop-out chat, or the full view if Settings → Chat says so. The direct message list unfolds to show it.
- **Menus and notices.** Picture menus, message extras, role menus, tags, the attachment bar, the menu bar and the quick switcher match. Notifications, spoken messages, thread news and server notices do too. Notices use the same colors for success, warnings and errors.
- **Voice and music.** The voice panel, stream tiles, soundboard and music player use the web client's layout.
- **Call settings.** Test your microphone and camera under Settings → Voice & video, with a live level meter and an option to hear yourself. Choose the input, output, camera and camera quality before or during a call. Noise reduction offers a gate or AI suppression, matched to the web client. Screen share resolution, frame rate and bitrate are saved here too.
- **Sharing your screen.** The original share dialog is back: choose silence, all sound except Haven or a single app, then pick the screen or window in your system's own chooser. Your tile previews what others see and names the sound being shared. Backing out shows a notice.
- **Pick from pictures.** On Windows, macOS and X11 desktops the share dialog shows a picture of every screen and open window. Windows and Linux put the sound choices beside them: one app, everything except Haven or, on Windows, the window you picked. If sound cannot start, the share goes ahead without it and says so.
- **Voice overlay.** A small see-through window above your games shows who is in the call, who is talking or muted and the latest chat messages. Clicks pass through it. Turn it on from the tray menu, then drag it anywhere or snap it to a corner and pick its size and opacity. Available on Linux, Windows and macOS.
- **Media keys.** Play, pause, next and previous on your keyboard control the music shared in a call. The system's media panel shows the song and who shared it.
- **Shortcuts in other apps.** Mute, deafen and push to talk keep working on Windows and macOS while another app is in front. macOS asks for permission once if you pick push to talk or a mouse button. The middle mouse button can no longer be recorded by accident.
- **Calls on weak connections.** Camera and screen pictures shrink and sharpen with the line instead of freezing. Lost pieces are sent again, and a viewer who falls behind gets a fresh picture at once. Each viewer receives the size that suits their own connection. Video works in both directions with the web client when either side starts it.
- **Server management.** Added personas, user groups, badges, bot accounts, webhooks, Discord bridge and import, channel permissions, member defaults, server updates, restore, templates, the setup wizard and layout editing.
- **Member administration.** Clean up many accounts at once with filters, a preview and a confirmation. Handing the server to someone else asks for an authenticator code when you sign in through SSO, and shows why a transfer was refused.
- **Suggestion lists.** Fields that offer known servers, tags or members now show them while you type.
- **Servers with their own certificate.** A server with a self-made certificate opens. The first certificate on your local network is remembered. For any other server, or when a certificate changes, Haven shows its fingerprint, issuer and expiry date and asks before it connects.
- **Arabic, Hebrew and mixed text.** Words run right to left with numbers, links and mentions in the right place. Messages, the message box, the caret and selection follow the reading direction.
- **Times stay current.** The status bar clock ticks, relative times count up and Today turns into Yesterday at midnight.
- **Server sync.** Syncing the server list spins its button and reports the result.
- **Text on the Mac.** Letters, emoji and line heights match the web client on macOS. The system font uses Apple's own size and spacing rules, Chinese, Japanese, Arabic, Hebrew, Thai and Hindi use the system's matching fonts, and light text is as bold as in the browser.
- **Your desktop's font on Linux.** Text uses the interface font set in GNOME, KDE and other desktops, the way the original app does.
- Lines with symbols from another font are as tall as in the browser on every system. Themes that ask for Helvetica, Times or Courier get the same stand-in font as in the browser.
- Empty lines no longer add extra space between paragraphs and headings.
- Pickers and cards that float above the page keep the theme's colors.
- Scroll position holds when messages above change size. State survives a page reload.

### Speed, calls and fixes

- Repaint only the parts of the window that changed. Moving theme effects no longer redraw everything around them.
- Rest between events. A quiet window sleeps longer and an unfocused one longer still.
- Open the window faster on Linux. Haven no longer checks every keyboard and mouse for a game controller at startup.
- Show the highlight and quick buttons for the first message the mouse meets, and clear them when it leaves the window.
- Include the VP8 video library in every Linux package, so cameras and screen sharing work on Ubuntu, Debian and Flatpak too.
- Run on macOS 15 and newer.
- Keep the emoji list in one block of memory. This frees thousands of small reservations and the page tables behind them.
- Draw large moving gradients such as the water theme at the right size and speed.
- Scale, convert and encode shared screens in a separate helper process, so the window stays responsive while you share. The helper carries the sound of the whole computer or one app and leaves Haven's own sound out.
- Shrink large windows in even steps for the share dialog, so thin text stays readable in the small pictures.
- Keep memory flat while watching a stream or using the camera. The app reuses one picture buffer and one encoder per stream.
- Send a full picture as soon as a camera or screen reaches someone who just joined.
- Fix calls that carried sound one way when the direct line opened before the server's answer, and calls that stalled when the last handshake packet was lost.
- Keep connections and helper pipes from blocking the window on Apple silicon Macs.
- Move a call to the next microphone or speaker when the current one is unplugged. Turn the camera off when it is unplugged, and say so when your chosen camera is missing.
- Keep saved choices when a menu refreshes itself. A camera that was unplugged stays your choice for next time.
- Center items across a grid cell, share spare height between grid rows and read line heights written with spaces.
- Center wrapped rows inside a minimum height and size drop-down menus as Chrome does.
- Draw color emoji and symbols on Windows from the fonts it ships with. Windows and macOS now use any installed font a theme asks for, in the closest weight.
- Redraw animated names only when their next step is due.
- Shortened text backs up a word when the dots don't fit. Escape clears the member search and the × keeps the cursor in the box.
- Honor the server's relay-only setting when joining or reconnecting a call. Keep direct addresses out of relay offers and answers. Support UDP TURN endpoints from lists and reject unsupported relay-only configurations.
- Revalidate cached page, language and layout files at launch. Load management data when Admin opens and cancel pending management requests when switching servers.
- Include the theme color probe in the first render and make room for account names beside the sidebar buttons.
- Show download links and audio players for older attachments that omit the file size. Keep the same upload path checks for encrypted and ordinary attachments.
- Skip a full stylesheet rebuild when the window reports unchanged safe area rules. Releasing a stale editor now checks that the window is still open.
- Restore the last signed-in server on launch. Ignore late thread lists for other channels and open older topics from the Threads list.
- Keep thread and direct message drafts separate. Send stickers and GIFs to the conversation that opened the picker.
- Resize a docked thread by dragging the edge. Move a floating thread by its header. On narrow toolbars the plus menu keeps the main editor and Send button visible.
- Reuse parsed permissions and display settings until the server data changes.
- Drag across message text and links to copy a selection. Editors keep their own selection and clipboard shortcuts. The message menu can copy the whole message.
- PiP and thread composers accept pasted images, file selections and dropped files. Reopened encrypted DM images use the conversation's keys.
- Use matching GIF button outlines and a consistent default glyph set when the server provides it. Preserve explicit icon preferences.
- Skip redundant panel checks between frames while idle. Input, downloads and calls still receive immediate updates.

- Translucent elements share a render pass when their bounds are disjoint. Single draws apply opacity directly.
- Reuse an unchanged background beneath animated content. Short GIFs replay from GPU memory after their first loop. Extra frames share a 32 MiB pixel budget and a 177-texture limit. Larger animations continue streaming.
- Startup loads the chosen layout and skips the legacy UI setup. Public immutable uploads can reuse the local copy until the server's freshness limit or seven days.
- Voice shortcuts use window events while focused. Background shortcuts start during calls. A quick press and release between frames now toggles mute.
- Server switches clear the old page's text, close pending downloads and release cached image and font bytes. The Linux x86_64 review build returns unused pages of large buffers to the OS.
- Unfocused windows pause animated GIFs. Idle windows wait for input between network checks. Calls keep their existing polling interval.
- Hidden panels defer image requests until opened. Downloaded images with fixed dimensions repaint without resizing the whole page.
- Server icons and management actions now check that the original server still occupies the selected row. Switching servers leaves the old call. A failed page load retries automatically.
- Remote camera and screen tiles now display decoded video. Call status reports when local keys are missing or peer keys are pending.
- Message Timestamps refreshes relative times. Auto-Translate and Haven Glyphs follow the active account. Disabling the icon pack restores the original controls.

## v3.1.9 (2026-12-19)

- **Crash fixed.** A message with a character that only a bitmap font (such as Terminus) has could close the app (3.1.8).
- Links open in the browser again.
- Removed leftover debug output from 3.1.8.

## v3.1.8 (2026-12-19)

- **Crash fixed.** Changing servers or reconnecting with a layout active could close the app (3.1.7).
- **Braid layout.** Braid now works in the desktop app: servers fold into the sidebar, the voice dock, the Menu with its Channel, View and App sections, merged message runs, Braid spacing and the Braid text size sliders in Settings.
- Layout stylesheets apply in the same order as the web client, and theme styles no longer override layout styles.

## v3.1.7 (2026-12-19)

- **Themes draw like the web client.** Layered theme backgrounds (Christmas garland, forest, cabin, moon, tree and snow) position, size and repeat correctly, and the page background no longer covers decorations placed behind content.
- **Layouts switch live.** Settings > Layout & Density now changes the layout on the spot: Original, Compact, Channel Tabs, Chrome and Focus Classic, with the same structure, menus and controls as the web client. Focus Classic brings its rail, Activity inbox, You pane and rail editor.
- **Server list sync.** Your server list syncs through your account, encrypted with your password, the same way the web client does it. Sync Server List runs it on demand.
- **Variable fonts.** Fonts with a weight range draw at the real weight instead of a faked bold.

## v3.1.6 (2026-12-19)

- **Crash when changing servers fixed.** Moving the mouse after the page changed could close the app (3.1.0 to 3.1.5).
- **Your servers carry over.** Every server from the old desktop app's list shows in the server bar. Servers you add or remove stay in step with that list.
- **Switch Server on the sign-in page.** The button at the bottom opens the picker with your recent servers, an address box and the Welcome Screen button. Ctrl+Shift+S opens it too.
- Signing in from the Welcome page no longer replaces another server's entry.

## v3.1.5 (2026-12-19)

Host My Server on the welcome page, a closer match with the web client and on-device 3D avatar animation for camera calls using Google's Apache-2.0 GNM v4 head suite.

- **Host My Server.** The welcome page finds a Haven server folder on this computer or lets you browse for one. It starts the server, shows the log while it boots and connects when it is ready. The folder is remembered and the server stops when Haven Desktop quits.
- **Animated GIFs play.** Pictures and emoji in GIF form run frame by frame at their own speed while they are on screen, with partial frames and both clearing modes handled.
- **Dialog buttons stay in view.** Save, Cancel and Done sit on the bottom edge of every dialog as they do on the web. The CSS engine now reads `:nth-child(n of selector)` and `:nth-last-child(n of selector)`.
- **Activities.** The window lists the server's full game catalog with icons and descriptions. Admins get the Flash games download button and everyone else sees a note to ask one. A game opens in your browser.
- **Thank You window.** Monthly supporters and donors load from the server with the Early Believers and Biggest Thanks tabs.
- **Search panel.** Filter chips such as `mentions:me` show under the result count. Search results and pins use the nicknames you set.
- **Manage channels.** Sub-channels sit under their parent, tags line up on the right and the Move to menu lists Top level and every parent channel. The action row stays dimmed until you tick a channel.
- **Channel list matches the web client.** Every row carries the tree arrow slot and sub-channels indent by depth.
- **Short link labels.** A bare link shows its site and page in up to 50 characters. The full address stays in the link and the hover title.
- **Theme picker.** The theme you wear stays in the list while it is unpublished.
- **Name color.** Settings > Role Display offers "Your name color" when you hold more than one colored role.
- **Voice buttons follow the Compact layout.** Join Voice sits on the channel row.
- **Fixed** a crash after a server answered the login request with a near-empty page.
- **OpenXR face on calls.** While the camera is on, Haven tracks expression on device and sends a 100-byte OpenXR blendshape packet (68 face and tongue weights plus neck, head, and eyeball joints) so a peer can pose a GNM OpenXR head without a video stream. The camera picture is still sent.
- **Gaze from the eyeball joints.** The expression mapper's eight `eyes_look_*` outputs stay at 0. Haven fills them from the `left_eye` and `right_eye` joint rotations.
- **Weights stay off git.** GLR-Small, the OpenXR expression mapper, and `gnm_openxr_head.npz` load from a local cache when their SHA-256 matches the v4 release. With no weights, no camera, or no TFLite hook, the avatar falls back to a geometric expression estimate or a still face. Nothing in the packet is an identity code.

## v3.1.4 (2026-12-18)

Fixes typing and brings your saved servers over from the previous app.

- **Typing did nothing.** Text fields never asked the system for text input, so the server address, sign-in and message boxes ignored the keyboard. A field now takes typing as soon as it has focus.
- **Saved servers carry over.** On first launch the app reads the server list and the remembered server from the previous Haven Desktop install and opens your server's sign-in page.
- **Recent servers.** The Join a Server page lists every saved server by name with the most recent first.

## v3.1.3 (2026-12-18)

Fixes a crash on pages that draw only flat colors.

- **App closed right after opening.** The animation step read the first background layer even when the page had none, so the app exited with `index 0 out of bounds (hv_anim.he:158)`. It now skips that step when a page has no layers.

## v3.1.2 (2026-12-14)

Fixes the blank window on launch in v3.1.1.

- **Welcome screen failed to load.** `gate::root()` returned a pointer into a temporary buffer, so the resource path was invalid, the welcome files could not be read, no frame was drawn, and compositors such as KWin never showed the window. It now returns an owned copy of the path.

## v3.1.1 (2026-12-13)

Cross-platform parity polish across Linux x86_64, Linux ARM64, macOS Apple Silicon, and Windows x64, plus full hosted repository rollout (APT, Flatpak, Arch pacman, and Amni OS).

- **Windows HTTPS TLS trust store & single-instance lock.** Exports trusted roots from the Windows `ROOT` store (`Crypt32`) into `SSL_CERT_FILE` at startup so HTTPS servers verify natively on Windows, backs single-instance locking with a Win32 named mutex (`Local\HavenDesktopSingleInstance`), and supports Windows Start on Login via `HKCU\...\Run`.
- **Cross-OS screen sharing, clipboard image paste, and media presence.** Native macOS `screencapture` and Windows screen capture in `cam.gold`, macOS `osascript` and Windows clipboard image paste in `app.gold`, and macOS Spotify/Apple Music presence alongside Linux MPRIS.
- **`haven://` deep links, custom certs, CLI flags, and update checks.** Supports `haven://host[:port][?ssl=0]` links, `--user-data-dir`, `--hidden`, saved window bounds, custom trusted CA certs in `<config>/certs/*.pem|*.crt`, synchronized `v3.1.1` About version, and non-blocking startup checks against `latest.json`.
- **Complete ARM64 & Debian APT parity.** Adds pure Helium native `Haven-Desktop-aarch64.AppImage` and GPG-signed `Haven-Desktop-aarch64.flatpak`, and aligns Debian `.deb` metadata to `Package: haven` (`Provides/Replaces: haven-desktop`) for seamless `apt upgrade`.

## v3.1.0 (2026-12-13)

Replaces Tauri and CEF entirely with the pure native Helium desktop client across Linux x86_64, Linux ARM64, macOS Apple Silicon, and Windows x64.

- **Pure native Helium + SDL3 GPU client everywhere.** Zero Tauri, zero CEF, zero Chromium, zero WebKitGTK, zero WebView2. Renders natively on Vulkan (Linux, Windows) and Metal (macOS) with FreeType + HarfBuzz text shaping and native Opus/VP8/SpeexDSP WebRTC media.
- **Massive size and memory savings.** Live Linux GPU footprint drops from ~731 MB PSS (CEF) to ~117 MB PSS; release downloads drop from 106–140 MB to 4–8 MB across every platform (`Haven-Desktop-amd64.deb` 4.3 MB, `Haven-Desktop-x86_64.AppImage` 6.2 MB, `Haven-Desktop-x64.zip` 5.9 MB, `Haven-Desktop-arm64.dmg` 8.1 MB).
- **Cross-platform builds for all desktop targets.** Native Apple Silicon `Haven.app` / signed `.dmg` with self-contained Frameworks, standalone static Windows x64 `Haven.exe` (Vulkan + Opus + VP8 + SpeexDSP), portable Linux x86_64 (`.AppImage`, `.deb`, `.tar.gz`), and Linux ARM64 (`.deb`, `.tar.gz`) with bundled glibc 2.34+ `libSDL3.so.0`.
- **Native security hardening.** 15 native security fixes covered by `native/src/t_sec.he` (22/22 pass): strict URL/host validation, path traversal sanitization, bounded GIF/Ogg/CSS decoding, hardened file permissions, and zero-trace E2E key cleanup.

## v3.0.2 (2026-12-02)

Fix 100% CPU UI freeze when a Bluetooth or USB input device sleeps or disconnects.

- Detach and close revoked `/dev/input/event*` FDs on `POLLHUP`/`POLLERR`/`ENODEV` instead of spinning GLib's main loop.
- Watch `/dev/input` via `inotify` to automatically re-attach hotplugged/reconnected keyboards and mice.
- Harden X11, PipeWire, and Discord IPC GLib FD watchers against `POLLHUP`/`POLLERR`/`POLLNVAL` spin.

## v3.0.1 (2026-12-02)

Fix switching to background-preloaded servers showing a blank purple screen until hard refresh.

- Allow initial navigation to the preloaded server's origin while `CefBrowserView` is created in `preload_views` and `reach_done`.
- Reload any blank/`about:blank` preloaded view automatically on activation.

## v3.0.0 (2026-12-02)

Linux x86_64 rebuilt on native Helium + embedded Chromium (CEF), replacing Tauri/WebKitGTK. Level with upstream Haven Desktop 1.9.1.

- **Native Helium + Chromium engine on Linux x86_64.** Drops WebKitGTK entirely, fixing Linux voice, screen share, Wayland/NVIDIA rendering, and multi-gigabyte Rust build caches.
- **Full Electron 1.9.1 feature parity.** Voice overlay (avatars, drag-to-move, multi-monitor corner snap, click-through/layer-shell), passive XI2 hold-mode PTT/PTM + global shortcuts + media keys, multi-server view pool (up to 9 views with background keep-alive and strict active-view IPC isolation), PipeWire per-app audio routing, VAAPI/H.265 encoder reporting, App Activity / Rich Presence (MPRIS + Discord IPC), self-signed certificate trust with pin replacement and captive-portal/VPN detection, native JS dialogs, spellcheck & media context menus, local server hosting with crash restart and boot auto-host, and English / Português (Brasil) i18n.
- **Linux x86_64 packages.** Ships `.deb`, `.AppImage`, `.flatpak`, `.tar.gz`, signed APT/Arch/Flatpak/Amni-OS repositories, and AUR `haven-chat-bin`. Direct download links for macOS Universal, Windows x64, and Linux ARM64 remain on 2.7.4 (`legacy/tauri-2.7`) until native Helium ports land for those platforms.

## v2.7.4-tauri (2026-12-02)

macOS Cloudflare Link Server and SSO passkey handoff fixes, Linux KDE taskbar flash fix, unread tray dot, and Keep in tray toggle. Level with Electron 1.8.4.

- **macOS Cloudflare verification and Link Server.** Stop injecting the desktop bridge script into third-party iframes such as Cloudflare Turnstile, send a standard Safari user agent from macOS main and popup webviews, and allow Cloudflare challenge subdomains inside the webview so Link Server verification finishes instead of spinning endlessly.
- **macOS SSO passkey login.** Add loopback system-browser OIDC handoff (`oidc_start_browser`) so signing in with SSO uses Safari/system passkeys when the server supports desktop handoff, plus an in-page fallback banner to open SSO in the system browser when WebAuthn is unavailable in WKWebView on older servers.
- **Linux KDE taskbar flash disable.** Explicitly clear window urgency and use low notification urgency when Taskbar flash is disabled so KDE Plasma does not highlight Haven on other virtual desktops.
- **Unread shows on the tray icon.** When any server has something unread, the tray icon (Linux, the macOS menu bar and the Windows tray) gets a red dot and the tooltip says so; it clears when everything is read. Level with Electron 1.8.4.
- **Keep in tray from the tray menu.** The tray menu has a "Keep in tray when closed" switch, in step with the same setting in Desktop settings.

## v2.7.3-tauri (2026-11-24)

Linux ARM64 builds, a signed pacman repository for Arch Linux, and activity from your other apps. Level with Electron 1.8.2.

- **Linux ARM64.** Haven now ships for ARM64 Linux (Raspberry Pi 4 and 5, ARM laptops and servers) as a .deb, an AppImage and a Flatpak, and the APT and Flatpak repositories carry it. Pick the file whose name ends in `_arm64` or `_aarch64`.
- **Arch Linux repository.** `haven-chat-bin` is now in a signed pacman repository on downloads.amni-scient.com, so Haven updates with the rest of the system (`sudo pacman -Syu`). Setup steps are in `packaging/arch/README.md`.
- **Opening Haven again from the Flatpak brings back its window.** A second launch of the Flatpak no longer opens a second copy of Haven; it shows the one already running, the same as the .deb and the AppImage.
- **Activity from your other apps (Haven #5894).** Games and music players that support rich presence, the kind that shows in Discord, can show as your activity in Haven on Linux and macOS. Switch it on under Settings > Activity > Show activity from apps on this computer (the server needs Haven 4.30.0 or newer). It is off until you do, the app asks you for each server separately, and a server only ever gets what apps announce while you are on a page you said yes to. Only text is shared: nothing is looked up and no artwork is fetched. Haven listens on the first free `discord-ipc-N` socket, so a running Discord is left alone. The Flatpak creates it under `app/com.discordapp.Discord` in your runtime folder, where games already look for the Flatpak Discord. A game that only checks the top-level runtime folder needs a one-time link, described in the guide.

## v2.7.2-tauri (2026-11-19)

Haven opens again on Wayland desktops where it closed at launch with "Error 71 (Protocol error)". Level with Electron 1.8.2.

- **Opens on Wayland with NVIDIA.** On KDE and other Wayland desktops with NVIDIA's driver, Haven closed as soon as it started, Flatpak included. Haven now turns on WebKit's safer graphics path there before its window opens.
- **Recovers from a graphics crash on any GPU.** If Haven closes in its first 17 seconds, the next launch uses the safer graphics path, and a second crash moves it to XWayland where an X server is available. Graphics settings you set yourself always win.
- **Arch Linux package.** `packaging/aur` builds `haven-chat-bin` from the release .deb with `makepkg -si`.
- **Updates leave pacman installs alone.** Haven hands an update to dpkg only when dpkg installed it, so an Arch system that also has dpkg is no longer offered a .deb install over its pacman package.

## v2.7.1-tauri (2026-11-09)

In-app updates now install on every Linux setup. Level with Electron 1.8.2.

- **Updates install on .deb installs.** Haven installed from the .deb or the APT repo stopped with "The update could not be installed", because the update feed only offered the AppImage. The feed now carries the .deb too, and Haven asks for your password to install it.
- **Updates install on systems without dpkg.** Haven running from its own copy, as it does on Amni OS, now replaces that copy with the new version.
- **No update offers Haven can't carry out.** When your package manager owns the install and Haven can't change it, Haven leaves updates to the package manager and says so under Check for Updates.
- **A failed update says why,** instead of only saying it could not be installed.

## v2.7.0-tauri (2026-11-03)

Push to mute, media keys for Listen Together, muting any server from the server bar, and a way back for a window you can't reach. Level with Electron 1.8.2, plus the tray's Move window to main screen from the next Electron release.

- **Push to mute.** A new hold shortcut under Desktop shortcuts mutes your mic while it is held and puts it back as it was when you let go, and push to talk can't open the mic while it is held. It also follows its key inside the Haven window, which Wayland needs. Needs Haven server 4.25.0 or newer. Unlike the Electron app, which only listens to the key, Haven Desktop takes the key from other apps while it runs, so a game won't see it: pick a key or combination your game doesn't use.
- **Media keys control Listen Together.** Play/Pause, Next and Previous on the keyboard run the shared player while it plays (and for a few minutes after you pause it), if you are allowed to control it. Haven only holds the keys while that is true, so they go back to other apps when the music stops.
- **Mute any server from the server bar.** Right-click a server's icon to mute it, or mute it except for @mentions, and muted servers show a 🔕 mark. A server muted from another server's bar saves the mute to your account there the next time you open it. Needs Haven server 4.23.0 or newer.
- **A window you can't reach can come back (Haven #5847).** The tray menu has **Move window to main screen**, which takes the window out of full screen or maximized and centers it on your main monitor, for when Haven sits on a monitor you can't see, such as a VR headset that's off. **Show Haven**, clicking the tray icon and launching Haven again do the same when the window is on no connected monitor. The window always opens centered on the main monitor, so it can't start on a monitor that's gone. On Wayland the system places windows, so there these only show and focus Haven.
- **A full screen stream covers the whole window (Haven #5755).** The members list, the sidebar and other parts of the page stayed on top of it and could still be clicked or dragged through it.
- **Mute, deafen and toggle push to talk can no longer be a single letter key,** since a desktop shortcut takes its key from every app on your computer and typing that letter anywhere would flip it. Hold push to talk and push to mute can still use one.
- **A new push to talk key works inside the Haven window right away,** instead of after a reload.
- **Servers on your local network keep their certificate.** A server at a local address (192.168.x.x, 10.x.x.x or a .local name) still connects without a question the first time, and its certificate is now remembered, so a different certificate answering for it later asks first, as it does for other servers. This computer (localhost) stays automatic.
- **Pasted and dropped files attach once.** Pasting files or a screenshot into a message box on Linux queued every file twice, and dropping files on the chat did the same on Windows, macOS and Linux. Each file now attaches once, and pasting into a thread, DM pop-out or forum post goes to that box.
- **Certificates from the distrusted eMudhra (emSign) CA keys are refused** (rustls-webpki 0.103.16, webpki-root-certs 1.0.10).
- Not ported: the **voice overlay for games** (Electron #70). It needs a see-through window that stays above games, and in this app that would mean turning on macOS private APIs for see-through windows, and on Linux, where Haven Desktop runs as a native Wayland app with no X11 mode, the system can't keep a window on top. Videos and sounds already get the webview's own right-click menu (Haven #5825) with play, mute, loop, controls, save and copy address. Electron-only and not needed here: the 1 pixel window edge on Windows, the share picker's window audio and game list, the PipeWire app list fixes, Electron 42.11.17, the electron.exe icon and source-run shortcuts, and the rules that stop a background server page from using the mic, opening the browser (#71) or reading settings, since Haven Desktop shows one server page at a time and has no background server pages.

## v2.6.1-tauri (2026-10-12)

Works on VPNs, guest Wi-Fi, trusted networks and mobile hotspots without confusing questions. Level with Electron 1.6.2.

- **Windows and macOS check server certificates.** Windows started its webview with `--ignore-certificate-errors` and macOS accepted any certificate, so any network or VPN could stand in for your server without a word. Both now follow the same rules as Linux: the system checks the certificate first (the Windows certificate store or the macOS keychain, including roots you or your company installed, with missing intermediates fetched by the system), and only a certificate it rejects gets the single question per server and certificate, with the same wording, Details, remembered certificates and redirect page as on Linux. Servers on your own network stay automatic, and a self-signed server elsewhere asks once and then connects as before. On Windows the question is a standard Windows dialog; on macOS it is a sheet on the Haven window.
- **Windows: starts on a PC without the Visual C++ Redistributable.** The app needed MSVCP140.dll (since at least 2.5.6), so on a fresh Windows it stopped with "MSVCP140.dll was not found". The C++ runtime is now built into the app.
- **Servers that send only their own certificate connect without a question on Linux.** Some servers (haven.moviethingy.xyz among them) leave out the Let's Encrypt intermediate, and Linux has no way to fetch it, so the app asked whether to trust a perfectly valid certificate. The common public intermediates (Let's Encrypt R10–R14, E5–E9, YE/YR and their roots, Google Trust Services, Sectigo/ZeroSSL, DigiCert) now ship with the app as chain material, checked against your system's trusted roots. Anything else is fetched from the certificate's issuer link once and cached.
- **Your system's trusted certificates come first.** A company or VPN root you installed on the computer is trusted with no question.
- **One question, worded for what is happening.** When a VPN or network presents its own certificate for your server, the question says so ("Your VPN is presenting its own certificate", or "This network…"), names who issued it, suggests allowing the server in the VPN's web filter, and keeps the fingerprint and dates under Details. Servers on your own network or reached by IP keep the self-hosted wording. The question appears once per server and certificate, however many requests hit it.
- **Trusting a second certificate keeps the first.** Each server remembers every certificate you trusted, so switching between your VPN and your home network does not ask again. A certificate different from the ones you trusted gets the same single question saying so, instead of a dead end.
- **No questions about other sites.** When a network sends Haven somewhere else (a hotel or guest Wi-Fi sign-in page, a firewall's block page), the app no longer asks about that site's certificate or bounces it to the browser silently: it says "Your network or VPN redirected Haven to …" with **Open sign-in page** (in your browser) and **Try Again**.
- **The taskbar flash for notifications can be switched off** (Settings > Desktop App > Flash the Taskbar for Notifications, same switch as Electron's). On KDE Plasma the flash shows as an amber highlight that stays until Haven is opened; turning the switch off also clears one already showing.
- **Guest Wi-Fi sign-in.** When Linux reports a sign-in portal, the app shows "Sign in to this Wi-Fi to continue" and reconnects by itself once you are signed in.
- **Quiet reconnects.** A page load that fails during a network change is retried quietly before any error shows, and the connection page tries again by itself when the server can be reached again. On Linux, switching networks or turning a VPN on or off re-checks the server's certificate in the background so the chat reconnects without a reload.

## v2.6.0-tauri (2026-10-12)

- **New update signing key.** 2.6.0 is signed with a new updater key, so copies of 2.5.x installed from the AppImage or the Windows installer cannot update to it on their own: download 2.6.0 once and later versions update in-app again. Flatpak and Debian/Ubuntu users update through their package manager.
- **Linux packages from amni-scient.com.** A Flatpak remote (`flatpak install --from https://downloads.amni-scient.com/flatpak/haven.flatpakref`) and a signed APT repository (`curl -fsSL https://downloads.amni-scient.com/apt/install.sh | sh`) keep Haven updated with the rest of the system. Releases are built locally with `tools/release-linux.sh`.

Level with Electron 1.6.2.

- **One server list for every server.** The app keeps a single list that every server's sidebar follows (Haven 4.19.0 and later). A server you remove stays removed instead of coming back from another server's copy, opening it or adding it again brings it back, and the order you drag servers into and the names you give them show on every server, the newer rename winning. The list holds 100 servers instead of 20 and, when full, drops the one used longest ago. A name you type when adding a server is kept as your own, and a saved order can only move servers already in the list. A damaged saved list no longer stops servers from opening.
- **Server pages can no longer change your server list without asking you.** Adding, removing, renaming or changing the icon of another server, or opening a server you do not have, shows the app's own question naming the change and the server that asked. Reordering and a server reporting its own name need no question. A no is not asked again until you click to make that change again, and you can ignore a server's requests until Haven restarts. Addresses such as `http://nas:3000` open and stay in the list.
- **Server pages get only what Haven needs.** A server page could change the app's own settings (including the folder Host My Server starts from), start the local server, read the settings file directly, open windows, register global shortcuts, read the clipboard through the plugin, list the apps playing sound and start capturing one, and quit the app. Those are now reserved for the app's own screens. A server name containing HTML no longer runs as code on the Welcome and connection-error pages.
- **Server certificates are checked on Linux.** The app accepted every certificate from every host, so someone on the same network could pose as a remote server. A certificate your system trusts works as before, this computer and your local network stay automatic, and a remote server with a certificate of its own asks once whether to trust it and remembers the fingerprint; if that certificate later changes, the app says so and asks again. Servers you had already used are trusted on their next connection without asking. Windows and macOS still accept every certificate for now.
- **Joining a server by its public IP address** asks the usual certificate question instead of failing, and an `http://` address on the server's HTTPS port is opened as `https://`.
- **The update banner is back and reliable.** A found update shows as a banner on every server page (Update Now, then Restart Now) instead of a one-off dialog at launch, closing it keeps it closed until a newer version turns up, and the app checks again every six hours while it stays open. **Check for Updates** on the tray menu checks on demand and says when you are already on the latest version.
- **Push to talk does nothing outside a voice call.** The key no longer plays the mute sound or flips your saved mute state when you are not in voice. It reads the mic state from Haven itself, follows the key inside the focused window too (needed on Wayland, where the global shortcut sees nothing while Haven is focused), and a toggle counts once per press.
- **A slow connection no longer ends in "Connection Problem".** The app gave up on a server that had not answered within 15 seconds; it now keeps waiting while the page is still loading, up to 90 seconds, and never while a certificate question is open. On Linux, a load the app cancels itself (a retry, a redirect) no longer counts as a failure.
- **A server shows as soon as its page is ready**, the way a browser does, instead of holding the loading screen until every picture on it has arrived.
- **The taskbar flashes when a notification shows** and stops when you click into the app. Returning to the window hands keyboard focus back to the page on Linux.
- **Welcome and connection screens look like the rest of Haven.** The welcome window has an edge and the Amni OS title-bar buttons, the language menu and checkbox follow the theme instead of showing as white boxes, and the welcome, join and connection-error screens take the colors (light or dark) of the last server you used. The connection-error page lost its duplicate buttons and the gap under them, and Go Back to My Server no longer offers the server that just failed. The Desktop App settings hide switches that did nothing in this build (hide menu bar, force SDR, GPU vsync, frame-rate cap).
- Haven's website is haven-app.com.
- Not ported, Electron-only: X11 mode, the VA-API switch, the HDR colour profile, the Electron screen-share picker, hardware encoder preference and per-app audio in the picker (the webview's own share picker is used), and the hidden menu bar strip.

## v2.5.6-tauri (2026-10-11)

- **macOS.** A universal (Apple Silicon and Intel) `.dmg` is now published with every release. Self-signed Haven servers are accepted through a WKWebView certificate hook, unread messages put a badge on the Dock icon, the tray icon lives in the menu bar, and a server started from the app finds Node installed by Homebrew, nvm, fnm or asdf even when Haven was launched from Finder. System audio capture for screen share is not available on macOS yet.
- **Flatpak.** Linux releases include a `.flatpak` bundle on the GNOME runtime with tray, notifications, microphone and camera. It does not update itself; hosting a server from it needs Node on the host, so use the AppImage or deb for that.
- **Joining and creating channels.** The Join button and Enter key now accept a full invite link as well as a bare code, and Create sends the channel options (private, temporary, forum, add everyone, template) through the live connection. A join you asked for switches to the new channel; joins Haven repeats on reconnect are left alone.
- **Connecting from Welcome** no longer waits on a separate `/api/health` request first, which failed against servers that do not answer it and blocked the connection.

## v2.5.5-tauri (2026-10-05)

- **Pop-up windows open.** Linking Steam or Spotify under Connections, the single sign-on consent page and game pop-outs called `window.open`, which a Tauri webview silently refused, so Haven reported "allow pop-ups" and nothing happened. Pop-ups now open in their own Haven window, close themselves when the page finishes, and have no access to the desktop bridge.
- **No false "Connection Problem" page.** A load that was superseded (Haven sending a signed-out `/app` to the login page, a blocked external link, a download) was treated as the server being down.
- **Microphone, camera and screen share on Linux.** WebKitGTK refuses media and device-list requests that nobody answers, so voice, webcam, screen share and named input devices failed. The app window now grants them (location stays denied).
- **Downloads on Linux.** Backups, audit logs and attachments save to the Downloads folder under a non-clashing name, with a notification saying where. Attachment links marked `download` are no longer turned into pop-ups.
- **Clicking a notification on Linux** brings Haven forward and opens the channel the message came from.
- **Start on login** really registers the app with the system, and **Start hidden** keeps the window in the tray on that launch.
- **OpenID sign-in** stays inside the app instead of bouncing the identity provider to the system browser.
- **Pasted file paths** are only read when that file is actually on the clipboard, so a server page can no longer ask the app to read arbitrary local files.
- Real STUN connectivity warnings are shown again when the webview has WebRTC (Windows, Amni OS); only WebRTC-less WebKit builds hide them.
- Shortcuts the system cannot register say so instead of reporting a conflict, the window size is saved without a disk write on every resize step, and returning to Welcome without an open server no longer leaves the next close stuck.

## v2.5.4-tauri (2026-09-29)

- **Notification banners for the channel you have open.** Haven only shows a banner for the open channel when the page is hidden, and WebKitGTK keeps the page "visible" while the window sits unfocused behind other windows, so those messages played the sound with no banner, on every server. The bridge now shows the banner itself when the window lacks OS focus (mentions, replies and DMs as usual, mutes respected), and stands down on servers whose own client already accounts for focus.
- **File uploads (zip, tar, pdf, etc.) via drag & drop and paste on Linux.** Disables Tauri's native drag-drop interception on webview windows so WebKitGTK's HTML5 drag-and-drop reaches the chat composer and message area. Also adds native `clipboard_read_files` command reading Linux clipboard file targets (`text/uri-list`, Nautilus/GNOME copied files) via Wayland (`wl-paste`) and X11 (`xclip`) when copying files in Linux file managers (Nautilus, Dolphin, Thunar) and pasting with Ctrl+V, reading the file data on the desktop host and cleanly queuing it into the composer attachment queue.
- **Fixed false "Couldn't paste the picture" toast on file paste.** Because WebKitGTK blocks DOM DataTransfer access to `text/uri-list` on paste events, pasting non-plain-text content like a copied `.zip` file previously fell through to `clipboard_read_image` and triggered a misleading error toast. The bridge now checks native clipboard files first and suppresses spurious image error toasts when clipboard content is not an image.
- **Suppress false STUN/TURN connectivity warnings.** When WebKitGTK is built without WebRTC (`-DENABLE_WEB_RTC=OFF`), STUN probes throw `ReferenceError` on `RTCPeerConnection`, falsely claiming all STUN servers are unreachable. The desktop bridge and web client now check if WebRTC is supported before probing and suppress false STUN unreachable warning toasts across all servers (including synchronous pre-paint suppression on older remote servers like `haven.moviethingy.xyz`).

## v2.5.3-tauri (2026-09-24)

- **Pictures copied from a browser paste on Linux.** A picture copied from Chrome, Amni Browse or a web page ("Copy image") puts an HTML `<img>` next to the image. WebKitGTK exposes only the HTML, and the paste rescue stood down whenever any text type was present, so nothing pasted. It now stands down only for real plain text, stops the stray HTML paste, and reads the picture instead.
- A failed rescue shows an error toast instead of failing silently, and a rescue that never answers releases after 10 s so later pastes still work.

## v2.5.2-tauri (2026-09-24)

- **Pasting a picture works on Linux again.** The WebKitGTK paste rescue read the clipboard image fine, then turned the PNG data URL into a blob with `fetch()`. Haven's CSP (`connect-src 'self' ws: wss: https:`) has no `data:`, so the fetch was blocked and the empty `.catch()` hid it: Ctrl+V and right-click → Paste did nothing. The bridge now decodes the base64 directly, and logs rescue failures to the console instead of swallowing them.

## v2.5.1-tauri (2026-09-22)

Level with Electron 1.4.30.

### Fixed
- **Removing a server froze the app until it was killed.** Older Haven servers
  ask with the page's `confirm()`. The dialog commands were synchronous, so they
  ran on the GTK main thread, and `blocking_show()` waited there for a dialog
  that needed that same thread. The dialog and file-picker commands are async
  now. Any `alert`, `confirm` or `prompt` froze the app the same way.
- **"Are you sure?" never waited for an answer.** The bridge and
  tauri-plugin-dialog both replaced `confirm()` with an async version, so it
  returned a Promise and `if (!confirm(...)) return;` carried on regardless:
  deleting users, restoring backups, removing servers. Outside macOS the bridge
  puts the page's own `alert`/`confirm`/`prompt` back, and on Linux the app
  answers WebKit's `script-dialog` signal with a GTK dialog, so `confirm()`
  returns true or false and `prompt()` returns what was typed.
- **A theme colour could crash the app.** `#aaé` sliced a UTF-8 character in
  half and, with `panic = "abort"`, killed the process. Non-hex colours are
  ignored.
- **The connection-error page was blank on Linux.** It was served from
  `http://tauri.localhost`, which only exists on Windows; Linux and macOS use
  `tauri://localhost`.
- **Switching servers and Retry froze the window.** The server reachability
  check (up to 1.5 s per address) ran on the main thread. The server-switch
  commands are async and Retry and "Go Back to My Server" run on a worker.
- **Pasting a picture on Linux was still blocked.** `clipboard_read_image` was
  missing from the command permissions, so the 2.5.0 paste fix never ran.
- **"Copy image" copied base64 text.** It writes a real image now.
- **Two tray icons.** The config and `tray.rs` each made one; the config one
  is gone, so theme colours land on the icon with the menu.
- **A removed server came back.** Removing it now clears it as the primary
  server, the startup server and its badge.
- **Starting a local server could kill other programs.** It ran `kill -9` on
  everything `lsof` matched on port 3000, including clients of a remote :3000.
  That is removed (a free port is picked anyway) and the start wait no longer
  blocks the window.
- **Mute, deafen and push-to-talk keys did nothing after a restart** until the
  shortcut settings were opened. They are registered at startup.
- **A bad remembered server left only a tray icon.** Startup falls back to the
  Welcome window.
- **Welcome window buttons match Amni OS.** Minimize and close use the same
  line glyphs, spacing and hover tile as the system title bar and Amni-Browse
  (close turns the theme red), instead of Haven-purple text glyphs.

## v2.5.0-tauri (2026-09-20)

Level with Electron 1.4.30. Linux (Amni OS) only; Windows behaviour is unchanged.

### Fixed
- **Voice on Linux: WebRTC is switched on in WebKitGTK.** WebKit ships with
  `enable-webrtc` and `enable-media-stream` off and wry never sets them, so the
  page had no `RTCPeerConnection` and Haven reported every STUN server dead.
  The main window now enables both. This needs a WebKitGTK built with
  `ENABLE_WEB_RTC`, which Amni OS provides through its own webkit2gtk-4.1
  package; on a stock distro package the setting has nothing to enable.
- **Pasting a picture on Linux.** WebKitGTK gives the paste event an empty
  DataTransfer for a clipboard bitmap (WebKit bug 218519). The bridge reads the
  image through the clipboard plugin and replays the paste with a real PNG
  file, so the composer queues it the same way it does on Windows.

## v2.4.1-tauri (2026-09-15)

### Fixed
- **Phone notifications arrive while the desktop app is open.** A Haven server
  skips mobile push for anyone who has a socket reporting visible, and WebView2
  kept reporting visible whenever the window sat behind other windows or in the
  tray. The bridge now folds the OS window focus into every `visibility-change`
  the page sends, and the Rust side pushes focus changes and the tray hide into
  the page, so an unfocused desktop lets FCM and web push reach the phone.

## v2.4.0-tauri (2026-09-10)

### Fixed
- **Connection-error buttons actually leave the dead server.** Welcome stays
  hidden instead of being destroyed, so Go Back to Welcome and Go Back to My
  Server can show it again. The page uses in-app actions instead of a dead
  WebView2 document.

## v2.3.0-tauri (2026-09-10)

### Added
- **Unreachable server is a Haven page now.** If localhost (or any server) refuses
  the connection, the main window leaves Edge's "can't reach this page" and shows
  Try Again, Go Back to Welcome, and Go Back to My Server when there is one.
  Those buttons keep Welcome hidden (not destroyed) so they can bring it back.
- **Remembered-server launch no longer flashes Host / Join.** That window stays
  hidden when skip-welcome is on. Closing the main window quits the app (unless
  Minimize to tray is on), so the tray does not keep a dead Edge page around.
- **Save Image uses a native save dialog.** WebView2 ignores `<a download>` on
  a lot of http(s) media, so the bridge takes the image bytes and opens the
  OS picker. Pair with a Haven server that calls `havenDesktop.saveImage`.
- Forum feed and gallery tile sliders live on the server (Haven PR #5630).
  Connect to a server that has that build and they show up here too.

## v2.2.0-tauri (2026-09-08) - level with Electron 1.4.30 + Haven-Desktop PR #52

### Fixed
- **Mute, deafen and push-to-talk shortcuts did nothing.** The global shortcut handler was an empty closure. It now emits the same events the Electron preload sends (`voice:mute-toggle`, `voice:deafen-toggle`, `voice:ptt-toggle`, `voice:ptt-down` / `voice:ptt-up`), and because the shortcut plugin reports press and release, hold-mode push-to-talk is real here, with OS auto-repeat ignored while the key stays down. Dispencer2's "hold spam-toggles" cannot happen on this build.

### Notes
- Screen sharing uses WebView2's own source picker on Windows, which already lists Haven's window, scrolls and follows the system theme, so the three Electron picker fixes in Haven-Desktop PR #52 have no Tauri counterpart.
- The web-side forum, NSFW, settings search and create-form changes (ancsemi/Haven PR #5595) arrive through the server, nothing to port.

## v2.1.0-tauri (2026-09-08) - level with Electron 1.4.30

### Added
- **Linux AppImage and deb** built by CI on Ubuntu 22.04 next to the Windows installer, published on the same release with `latest.json`.
- **Signed auto-update.** The app checks the release feed once at startup and offers to install a newer build, then restarts.
- **Themed app icon and title bar**, the way the mobile launcher icon works: the theme's background behind the hexagon-plus-H glyph in its accent, on the window, the taskbar, the tray, and on Windows 11 the caption bar.
- **Unread dot** on the taskbar icon while anything is unread (Windows).
- **Lean while hidden.** Minimized or in the tray, WebView2 is asked to run at its low memory target: the process tree drops from about 795 MB to 170 MB resident.
- `target="_blank"` links and `window.open` work: same-server deep links open in place, other links in the system browser.

### Fixed
- **Self-signed Haven servers loaded as "Your connection isn't private".** Accepted on Windows through the WebView2 process flags and on Linux through the WebKitGTK TLS policy, matching the Electron app. macOS has no hook in wry and needs a trusted certificate or plain http.
- **Every incoming notification switched the channel.** The toast command emitted the click event on show.
- **Switching servers from the rail opened the system browser.** The bridge aborted before the page had a root, so the web app fell back to `window.open`. Servers in the history also pass the navigation guard now.
- The exe carried the Tauri default icon; the icon set is generated from the Haven artwork.
- A second launch focuses the running app; the main window remembers its size.

### Upstream 1.4.27 to 1.4.30
Already in this port: Portuguese (Brazil) localization with the Language menu, the UTF-8 BOM fix in server detection, clipboard write-text. Electron-only and skipped: BrowserView bounds on Wayland and first maximize, the Autofill switch, the electron-builder AppImage runtime (Tauri's linuxdeploy runtime is separate; Linux testers please report any FUSE error).

## v2.0.0-tauri (2026-09-07)
- Tauri 2 port of Haven Desktop 1.4.26: welcome screen, host or join, tray, notifications, per-app audio capture (WASAPI / PulseAudio), Windows NSIS installer.
