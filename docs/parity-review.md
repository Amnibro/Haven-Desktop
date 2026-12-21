# Haven Helium review, December 20

## Live fixture and rendering, December 21

The isolated controller signed in to two disposable loopback servers. The `switches:18` test clicked the server rail and checked the active server, connection, page, composer and history after each transition. The Message Timestamps plugin showed four relative times before and after the sequence. For this test set `HN_PEER_PORT` to the second fixture's port. Use disposable databases, accounts and an isolated network.

The emulator call delivered 192 Android camera frames and 745 audio packets to the desktop test peer. The emulator displayed the peer's moving bars. Separate host runs with the mobile and desktop transports verified encrypted audio and video. Speech, relay calls and simultaneous camera and screen sharing remain separate tests.

`t_hvinput` checks for stale hover and focus rules after a page change. `t_speed` tests 27 class changes per frame in a 777-row panel. Status color changes used zero full layouts across 17 frames. An adjacent-sibling rule and a height change also applied correctly. Structural panel edits still require a layout.

## Repeatable checks

Run `t_parity` with an empty profile and networking disabled. It uses a local DOM and an in-memory outbound Socket.IO queue. It checks friend preferences, nested button clicks, name escaping, presence, removing the final friend, Notes to Self, stale server selection, malformed sync replies and upload destinations. `t_hvinput` exercises the input layer offline.

The live integration tests require a disposable home under `/tmp/`, an `HN_DIR` inside it and an explicit `HN_URL` of the form `http://127.0.0.1:3978`. Use a throwaway account on a test server. These tests can send messages, change settings and place calls. Never point them at a forwarded production service.

## Remaining verification

The Linux desktop welcome page and both mobile preview layouts rendered offline. Live cross-client updates, server switches during a real OS picker, relay calls, embedded games and third-party plugins require separate checks. The mobile Android package is a debug build. No device or iOS runtime was used.
