# Haven Helium review, December 20

## Live fixture and rendering, December 21

The channel menu now exposes Channel Settings if at least one nested action is available. The original test missed both Settings and Functions. The corrected menu expanded the group and opened the Functions panel at 1280 × 800. With that panel open the controller completed 18 rail switches. A second sequence kept the relative timestamps visible across 18 switches. The offline tests cover delegated access, empty groups, stale editor handles and Leave Voice without changing the selected chat.

The isolated controller signed in to two disposable loopback servers. The `switches:18` test clicked the server rail and checked the active server, connection, page, composer and history after each transition. The Message Timestamps plugin showed four relative times before and after the sequence. For this test set `HN_PEER_PORT` to the second fixture's port. Use disposable databases, accounts and an isolated network.

The emulator call delivered 192 Android camera frames and 745 audio packets to the desktop test peer. The emulator displayed the peer's moving bars. Separate host runs with the mobile and desktop transports verified encrypted audio and video. Speech, relay calls and simultaneous camera and screen sharing remain separate tests.

`t_hvinput` checks for stale hover and focus rules after a page change. `t_speed` tests 27 class changes per frame in a 777-row panel. Status color changes used zero full layouts across 17 frames. An adjacent-sibling rule and a height change also applied correctly. Structural panel edits still require a layout.

## Repeatable checks

Run `t_parity` with an empty profile and networking disabled. It uses a local DOM and an in-memory outbound Socket.IO queue. It checks friend preferences, nested button clicks, name escaping, presence, removing the final friend, Notes to Self, stale server selection, malformed sync replies and upload destinations. `t_hvinput` exercises the input layer offline.

The live integration tests require a disposable home under `/tmp/`, an `HN_DIR` inside it and an explicit `HN_URL` of the form `http://127.0.0.1:3978`. Use a throwaway account on a test server. These tests can send messages, change settings and place calls. Never point them at a forwarded production service.

## Desktop clipboard, thread delivery and server switching on December 21

The isolated Linux client accepted an X11 PNG in a thread and a PiP chat. The clipboard test switched the target before the data arrived and verified that the app discarded the pending files without posting. The thread tests checked that a group of uploads retains its caption and original parent and that failed uploads restore the correct draft.

The desktop harness enabled Message Timestamps and switched between two loopback servers 18 times. The harness returned to the original channel with relative times visible and no messages sent. A separate media test exercised local and authenticated loopback MP4 loading, playback, pause and resume. These tests do not cover the Wayland clipboard, a relay call or third-party plugins.

## Earlier offline verification

The Linux desktop welcome page and both mobile preview layouts rendered offline. Live cross-client updates, server switches during a real OS picker, relay calls, embedded games and third-party plugins require separate checks. The mobile Android package is a debug build. No device or iOS runtime was used.
