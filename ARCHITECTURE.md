# Haven Desktop architecture map

Haven Desktop is one native Helium program. It downloads the web client's own HTML, CSS, themes and language files from the Haven server and draws them with its own layout engine on Vulkan or Metal. Behavior that the web client keeps in JavaScript is written in Helium here. There is no browser engine and no JavaScript runtime.

```
Haven server ──REST / Socket.IO──► core ──► view, thr, dmpip, feature modules ──► hv_dom
      │                              ▲                                              │
      └─ app.html, CSS, i18n ─► page │                                 hv_css + hv_style
                                     │                                              │
window events ─► hv_input ─► ctl ────┘                    hv_layout ─► hv_paint ─► GPU
```

## Source rules

- `native/src/*.gold` is the source. `gold build x.gold` writes `x.he`; commit both. Each file is one namespace.
- A namespace matches its file name except these: `hv_anim` `anim`, `hv_css` `css`, `hv_dom` `dom`, `hv_font` `font`, `hv_img` `img`, `hv_input` `hin`, `hv_keep` `keep`, `hv_layout` `layout`, `hv_paint` `paint`, `hv_style` `style`, `hv_svg` `svg`, `hv_ua` `ua`, `hv_value` `value`, `gifs` `gifpick`, `modals` `modal`, `pickers` `pick`.
- The entry point is `haven.gold`. `mob_*.gold` belongs to the phone preview and `t_*.gold` to the tests.
- User-visible text comes from `page::tr("key")`, which reads the server's language files through `lang` and `langs`. `res/i18n` covers the text shown before a server is reachable.

## One frame

`haven::main` opens the window and calls `ctl::tick` until the window closes. Everything runs on that thread. Slow work uses non-blocking sockets that are polled each frame or a child process.

1. `core::pump` reads Socket.IO packets, HTTP replies and call packets for every signed-in server.
2. `ctl` reads window events. Shortcuts, the lightbox, the theme navigator and recorders get first refusal; `hv_input` handles the rest (hover, focus, selection, editing, scrolling) and queues clicks.
3. Each feature module gets its `step(s)`. A module compares a generation counter or its own flag before touching the page.
4. `page::loadstep` advances downloads. `STAGE` moves from -1 (failed) through 0–2 (loading) to 3 (ready).
5. `page::render` does the least work that is correct: restyle when `dom::DIRTY` is set, lay out when `hin::RELAYOUT` is set, paint when `hin::REPAINT` is set or an animation is due. `paint::partial` compares the new draw list with the last one and redraws only the areas that differ.
6. `ctl::idle` sleeps until input or the next network check when nothing changed. Waits grow after a quiet spell (`QUIET`) and again while the window is unfocused.

Signed-out screens take the `ctl::front` path, which hands the frame to `gate`.

## Page engine

| Module | Role |
| --- | --- |
| `hv_dom` | Node table, HTML parser, attributes, class and id lookup. `DIRTY` marks a structural change |
| `hv_css`, `hv_value`, `hv_ua` | Stylesheet parser, selector index, media queries, `calc`, colors and the default stylesheet |
| `hv_style` | Cascade, custom properties, computed styles, partial restyles for hover and class changes |
| `hv_layout`, `hv_font`, `md` | Block, inline, flex, grid, table and positioned layout; line breaking; FreeType and HarfBuzz text. Fontconfig finds fonts on Linux and the registry on Windows. `system-ui` on Linux is the desktop interface font (`font::desk`: GTK settings, then `gsettings` or the portal; `HN_UI_FONT` overrides it). On macOS CoreText names the family files and the fallback for each character; `sized` keeps one face per text size for Apple's optical sizes, tracking and emoji scale |
| `hv_paint`, `hv_anim`, `shaders/` | Layers, clipping, blur, shadows, gradients, transitions and keyframes drawn as GPU instances |
| `hv_img`, `hv_svg`, `gif`, `emo` | Picture decoding and budgets, vector icons, GIF frames, color emoji |
| `hv_input`, `input_hook` | Pointer, focus, selection, editing, IME; global shortcuts. Linux reads input devices or XInput2. Windows and macOS poll the bound keys. On macOS tap shortcuts go through the system hotkey service, which needs no permission |
| `hv_keep`, `wfill` | Hold the scroll position while content above it changes size; fit panels to a resized window |
| `page` | Downloads and caches the page, styles, fonts and pictures; `el`, `tr`, `lift`, `trunk`, `render` |
| `chord` | Channel order: server sort modes, manual group order, per-group modes, a member's own order and nested unread marks. `view`, `org` and `dnd` all sort through it |
| `dnd` | Drag and drop for channels, categories, sub-channels, direct messages, organize headers and the server bar. `step` runs once a frame. Sidebar and server bar redraws wait until the drop |
| `crop` | Picture editors for avatars, borders, banners and emoji. Border edits stay a list of steps (crop, move, resize, rotate, opacity, distort) with undo and history. Cropped files go to `crop/` in the data folder |
| `clips`, `aplay` | Video through an `ffmpeg` child process, voice notes and audio files |

Floating panels attach to `page::trunk()` (the `<body>` node) so they inherit theme colors.

Endless animations redraw on their next visible step. `hv_anim` reports that moment and `page::render` waits for it. Effects larger than their box, such as the water theme, scroll a repeating strip. They pause while the window is unfocused.

`paint::partial` keeps the last draw list in `PRIOR` and collects changed rectangles in `DAMAGE`. Items hidden behind solid ones are skipped. A canvas color, blur or transparency change repaints the whole window. In `t_ctl` the verb `exact` compares the partial picture with a full repaint pixel by pixel.

Every growing array reserves its own address range, which costs page tables even when the array is short. Pack large sets of short strings into one buffer with `dom::Sp` spans, as `pickers` does with `INK`, `ink` and `said`.

Use `layout::rect` for the place of one element: it climbs the parents. Use `layout::chart` when many places are needed: it walks the page once and fills the shared lists `SPOT` and `SEEN`.

Right-to-left text is laid out in reading order and moved into visual order one line at a time. `layout::direct` cuts words into units by character class (`font::class`) and applies the Unicode rules for numbers, brackets and punctuation; `layout::visual` places the units. Fragments keep their logical order, so selection and copying need no extra mapping. `layout::within` turns a text position into a horizontal place for the caret, clicks and highlights.

Warped pictures carry their depth to the GPU. `hv_paint` normalizes it at the center of the box and `shaders/hv.vert` applies it, so a warped border draws the same anywhere in the window.

## Network and security

| Module | Role |
| --- | --- |
| `core` | `Srv` holds one server's session, channels, messages, members, calls and uploads. Every server event is handled here |
| `prefs`, `fprefs`, `delivery` | Account preferences, friend preferences, read and delivery rules |
| `sec_vault` | Server certificates, protected tokens, `http_open`. Every request goes through `http_open`, which adds the trust kept for that host |
| `e2e`, `e2ui` | Encrypted direct messages (P-256 with ML-KEM), key storage and the passphrase dialogs |
| `grp`, `dsa` | Group encryption epochs and ML-DSA signatures |
| `rtc`, `dtls`, `vpx`, `cam`, `gnm` | WebRTC transport, Opus audio, VP8 video, camera and screen frames, 3D avatar. `rtc::watch` replaces a lost microphone or speaker; `cam::gone` reports a lost camera |
| `pkr`, `shr`, `cap`, `lnk`, `ptl`, `pwc`, `lens`, `eye`, `wnc`, `mcc`, `xwc`, `was`, `wos` | Screen share. `pkr` is the share dialog. `shr` starts the helper process and feeds its pictures and sound to the call. `cap` is the helper: it scales, encodes and paces up to two sizes. `ptl` asks the Linux desktop portal for a screen; `pwc` reads the picture and app sound from PipeWire. Everywhere else `eye` lists and reads screens and windows: `wnc` through GDI on Windows, `mcc` through ScreenCaptureKit on macOS, `xwc` through shared memory on X11. `lens` holds what they share: the source list and the current picture. On Windows `was` records one app or everything except Haven through process loopback, and `wos` holds the shared pieces: wide text, COM calls and the process list. `lnk` owns both ends of the helper pipe on every system |
| `ovl`, `ovw` | Voice overlay. `ovl` runs in the app: the tray menu, its settings and a report of the call every 0.15 s when something changed. `ovw` is a second helper process (`--overlay`): it draws the overlay page with the same page engine and copies it to a transparent, click-through window. On macOS the picture is a CoreAnimation layer, the window sits at screen-saver level on every desktop and the helper stays out of the Dock |
| `mkeys`, `wmk`, `mmk` | Media keys for shared music. Linux desktops talk to a player on the session bus (MPRIS); a plain X11 session grabs the keys instead. On Windows `wmk` fills the system media panel and falls back to global hotkeys. On macOS `mmk` fills the Now Playing panel, which also delivers the keys. The player exists only while music is playing or was paused in the last five minutes |
| `mic` | Microphone chain: echo removal, noise gate or AI suppression (weights in `rnnoise.bin`), level meter |
| `dstr`, `safe` | String checks and link safety: blocked hosts, look-alike addresses, spoofed links |

## Screens

| Area | Modules |
| --- | --- |
| Shell | `app` (servers, files, pickers on disk), `ctl` (input to action), `shell` (tray, badge, single instance), `dtop` (desktop settings, updater), `dsk` (menu bar, inspector), `rail` (server bar), `nav`, `qsw` |
| Signed out | `gate` and `eyes` (password reveal): welcome, sign in, register, recovery, two-step codes, invites, captcha, single sign-on, linked servers, bans, terms. `brw` runs a Chrome app window for steps that need one and for games; each sign-in profile folder is wiped when its window closes, and leftovers from a crash at the next sign-in. `wiz` is the first-run setup |
| Channel | `view` (header, list, history), `vmsg`, `vfmt` and `npv` (message markup and previews), `evt` (joins, bans, timeouts, pins), `mx`, `mdef`, `tstamp`, `lprev`, `lbox`, `pics`, `gal`, `tagp`, `srch`, `mvm`, `rcpt`, `pinp` (pins), `xlat` |
| Composer | `suggest`, `pickers` (emoji and stickers), `gifs`, `rpick`, `mtools`, `vrec`, `colorpop`, `dlist`, `selpop` |
| Threads and forums | `thr`, `thn`, `frm` |
| Direct messages | `dmm`, `dmpip` and `pipbox` (pop-out window) |
| Special channels | `cview` (calendar, bracket), `avail`, `dcv` (documents), `cty` (channel types) |
| Voice | `calls` (call settings in every panel, microphone and camera tests), `vcui`, `tiles`, `musui`, `sbx` (soundboard), `snd` |
| Activity | `games` (server's game list, one Chrome window per game, scores), `rich` (listens for rich presence from other apps). Both stop with the app |
| People | `usr`, `pcard`, `prof`, `avt`, `pers`, `bdg`, `ugrp`, `panels` (notices; `core::note`, `good` and `tell` feed them) |
| Settings | `sett`, `sdat`, `look`, `ntf`, `tzm`, `locp` (language picker), `acct`, `modm`, `thm` and `thc` (themes), `ptheme`, `fx`, `fxp` |
| Channel management | `org` (manage and organize windows), `chord`, `dnd`, `chm`, `cfn`, `cmenu`, `ssrv`, `ivl`, `packs` |
| Administration | `adm`, `adl`, `adc`, `adt`, `mem` (member list), `bkc` (bulk account cleanup), `ctx` (member actions), `roles`, `perm`, `rac`, `rtool`, `alg`, `mlg`, `rpts`, `amx` (transfer, tags), `mgr`, `sadm`, `abk`, `extu`, `impd`, `fry` |
| Bots and plugins | `bots`, `botm`, `bpart` |
| Plain interface | `app::tick` with `sheet` and `defs`, used by the phone preview and by `HN_OLD=1` |

A feature module usually has the same shape: `click(s, node)` returns true when it owned the click, `changed(s, node)` handles inputs, `step(s)` follows server data, `reset()` clears state on a server or page change.

## Sending a message

1. `ctl::send` reads the composer and handles slash commands and link warnings. `app::tail` sends the text.
2. Staged files go through `core::flush_att` and the upload queue (`core::up_run`). The destination channel, thread and reply are captured when the send starts, so changing channels cannot redirect it.
3. Encrypted conversations seal text and files in `core` through `e2e` or `grp` first.
4. GIFs and stickers use the same reply target as text: `core::say` in a channel, `thr::post_reply` in a thread, `dmpip::quick` in a pop-out. The bar closes after the send.
5. A chat opened by the server lands in `Srv.dmgo`. `ctl::landing` picks it up and `ctl::dm_open` chooses the pop-out or the full view. Sidebar clicks and channel links use the same function.
6. The server's echo adds the message. `core::caught` marks what has been read.

## Sharing a screen

1. `pkr::press` starts it. `shr::open` runs Haven again as a helper (`cap::run`) and talks to it over a pipe. A crash there cannot take the call down.
2. `ptl` opens the desktop's own chooser, then `pkr` shows the sound and encoder choices. The sound mode is remembered, the chosen app is not. `pwc` receives the picture and mixes the sound of every app except Haven, or of the one app chosen. Without the portal the helper lists its sources first (`T` packets carry name, picture and owner, `L` ends the list) and `pkr` shows them in a grid.
3. `cap` encodes a large and a small size. `vpx::ease` lowers the resolution when the picture gets too busy for the bitrate and raises it again later.
4. `rtc::spread` gives each viewer the size their line can carry. `told`, `trip` and `remb` estimate that line from losses, round-trip time and the browser's own reports.
5. `rtc::flow` paces packets. They are numbered and encrypted as they leave, so a dropped queue leaves no gap. After a drop nothing is sent until the next full picture.

## Showing activity

1. `games::step` reports a game opened from Haven. `rich::step` accepts local connections on `discord-ipc-0` to `9`, answers the handshake and keeps the newest activity per app.
2. `rich` asks once per server (`ctl::ask` 82) and stores allowed servers in `app-activity`. It sends names, details and times as `set-app-activity`, at most every 2.5 seconds.
3. The server applies the member's sharing switches and broadcasts the result. `core::doing` reads it for the rows in `view` and the card in `panels` and `pcard`.

## Uploading pictures and sounds

1. `app::pick_file` opens the system dialog and queues each path in `Srv.fpick` with the number of the field that asked for it.
2. `crop` takes still pictures first. Animated files skip the editor.
3. `avt` saves avatar, border and banner one request at a time. `mgr::ship` sends emoji, stickers and sounds, several files in one request, and `mgr::delivered` reports the result.
4. `abk::form` builds the request body. A path list separated by newlines becomes one part per file.

A certificate the system trusts is accepted. Loopback servers are always accepted. `sec_vault::judge` keeps the first certificate of a server on the local network, asks about a changed one and asks once about any other server's own certificate. `sec_vault::pump` repeats a request that was refused before a silent answer. `dsk::doubt` shows the question for the server you have open; `gate::trusted` opens the server again. A refusal holds until the user opens that server again. Trust is bound to the host and to the certificate's public key, so a renewal with the same key stays trusted.

## Files on disk

The data folder is `~/.config/haven-native` on Linux, `~/Library/Application Support/Haven` on macOS and `%APPDATA%\Haven` on Windows. `--user-data-dir` or `HN_DIR` overrides it.

| File | Content |
| --- | --- |
| `servers.json` | Server list and protected sign-in tokens |
| `settings.json`, `shell.json` | Window, desktop options, welcome choices |
| `prefs-*` | Account preferences per server |
| `e2e-*.json` | Encryption keys per account |
| `cert_pins.json` | Accepted certificates for self-hosted servers: public key hash and fingerprint per host |
| `gif.favs` | Favorite GIFs |
| `app-activity` | Servers allowed to show activity from other apps |
| `web-cache/`, `cache/` | Page files and pictures, safe to delete |

Tokens and keys stay out of logs, commits and bug reports.

## Platforms and packaging

- Linux builds directly. macOS, Windows and Linux ARM64 compile the emitted C with `native/plat/haven_mac.c` or `native/plat/haven_win.c`, which fill the gaps in the operating system's C interface.
- `native/plat/haven_gnm.c` builds the optional library behind 3D avatars. See [docs/gnm-v4.md](docs/gnm-v4.md).
- `tools/pack.gold` turns a finished build into an archive, an update, a `.deb`, an AppImage, a Windows zip or a Mac app and signs it. `tools/haven-release.gold` updates the update feed, Amni OS, AUR and pacman. `tools/haven-runtime.gold` prepares the runtime that returns freed memory to Linux.
- `packaging/` holds the Arch, AUR and Flathub recipes.
- Builds and tests run locally.

## Tests

| Test | Covers |
| --- | --- |
| `t_parity`, `t_npv`, `t_lines` | Offline checks of page behavior, message previews and line breaking |
| `t_hv*`, `t_page`, `t_view`, `t_vmsg`, `t_vfmt`, `t_speed` | Page engine, markup and restyle cost |
| `t_sec`, `t_e2e`, `t_e2f`, `t_grp`, `t_dsa`, `t_seal` | Encryption, key files, path and address guards |
| `t_dtls`, `t_rtc`, `t_stun`, `t_turn`, `t_voice`, `t_mic`, `t_vpx`, `t_cam`, `t_vcall` | Calls |
| `t_font` | Text widths and line heights against a table measured by a browser on the same system (`HN_TABLE`: family, weight, size, text, width, height) |
| `t_ovm`, `t_wmk`, `t_hot`, `t_mcc` | Overlay window and Now Playing panel on macOS; media panel on Windows; global shortcuts on every system; the ScreenCaptureKit plumbing on macOS with made-up pictures |
| `t_share`, `t_grid`, `t_pair` | Screen share helper through the portal; the same helper with its own list of screens and windows, also for Windows builds; a call between two clients or with a browser over a slow or lossy line |
| `t_ctl` | Drives the real client from a script in the `CTL` variable: click, type, hover, dump the tree, save a screenshot |

Live tests need a loopback server, a throwaway account and a disposable `HOME`. `testguard` stops them otherwise. Details are in [docs/parity-review.md](docs/parity-review.md).

## Speed and memory

Measured on 2026-12-25 with Haven Desktop 1.10.1, the original Electron app, and 3.2.2 on the same Linux x64 PC. Both used the same account, server and channel, a 1280×800 window and software drawing. Figures are medians of five runs, three for the quiet channel. Memory is PSS plus swap over every process. CPU is the share of one core. Bold marks a line the original wins.

| | Original | 3.2.2 | Why |
| --- | --- | --- | --- |
| Memory, busy channel | 513 MB | 210 MB | One program draws the page. The original runs a full browser. |
| Memory after scrolling and typing | 693 MB | 225 MB | Pictures are kept at the size chat shows them and released when unused. |
| Processes | 10 | 1 | The browser splits its work across helper programs. |
| Channel list ready, saved sign-in | 2.6 s | 0.9 s | The page is built directly from saved files. |
| Key press to letter on screen | 52 ms | 34 ms | Only the text box is drawn again. |
| CPU while typing | 31 % | 17 % | |
| CPU at rest, busy channel | 8 % | 2 % | Moving avatars and names are drawn again on their own. |
| CPU at rest, quiet channel | 5.7 % | 2.1 % | The app sleeps between changes and wakes about a quarter as often. |
| CPU while scrolling | **69 %** | 187 % | 3.2.2 draws the message area again for each frame. The original slides a finished picture of it. |
| Frames shown in the scrolling test | 507 | 669 | |
| Time between frames while scrolling, typical | 17 ms | 8 ms | |
| Time between frames while scrolling, longest | 225 ms | 183 ms | Large pictures are decoded beside the page. |
| First window on screen | **0.33 s** | 0.65 s | The original shows an empty window first. |
| Kernel page tables | **8 MB** | 17 MB | Every growable list reserves its own address range. |
| Download, AppImage | 122 MB | 9.5 MB | No bundled browser. |
| Download, Debian package | 103 MB | 6.5 MB | |
| Download, Windows | 115 MB | 9.7 MB | |
| Installed size, Linux | 324 MB | 32 MB | |

The test PC drew both apps without its graphics chip. On 3.2.1 about two thirds of the scrolling cost was the processor standing in for that chip.

Where 184 MB went in one run of 3.2.2: 54 MB for the software drawing driver, 35 MB for pictures and drawing surfaces, 26 MB for Haven's own data, 23 MB for the shared heap that the libraries use, 20 MB for other system libraries, 19 MB for the Haven program and 6 MB for fonts and small items.

## Where to start

| Task | Look at |
| --- | --- |
| Something looks wrong | Compare the same element in the web client, then `hv_style`, `hv_layout`, `hv_paint` |
| A button does nothing | `ctl::events`, then the module that owns the button's id |
| New server event | `core::on_event`, then a generation counter and a `step` |
| Page fails to load | `page::loadstep`, `web-cache/` |
| High memory or CPU | `ctl::idle`, `hv_img` budgets, modules that set `dom::DIRTY` each frame, whole-page lists built in a `step` (use `layout::rect`), `paint::DAMAGE` covering more than what moved |
