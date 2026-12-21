# Haven Helium review, December 20

## Repeatable checks

Run `t_parity` with an empty profile and networking disabled. It uses a local DOM and an in-memory outbound Socket.IO queue. It checks friend preferences, nested button clicks, name escaping, presence, removing the final friend, Notes to Self, stale server selection, malformed sync replies and upload destinations. `t_hvinput` exercises the input layer offline.

The live integration tests require a disposable home under `/tmp/`, an `HN_DIR` inside it and an explicit `HN_URL` of the form `http://127.0.0.1:3978`. Use a throwaway account on a test server. These tests can send messages, change settings and place calls. Never point them at a forwarded production service.

## Remaining verification

The Linux desktop welcome page and both mobile preview layouts rendered offline. Live cross-client updates, server switches during a real OS picker, relay calls, embedded games and third-party plugins require separate checks. The mobile Android package is a debug build. No device or iOS runtime was used.
