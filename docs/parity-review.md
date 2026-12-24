# Testing Haven Desktop

How the native client is checked against the original app and the web client.

## Rules for live tests

- Run a disposable Haven server on loopback and sign in with throwaway accounts. The tests send messages, change settings and place calls.
- Set `HN_URL` to `http://127.0.0.1:PORT`, `HOME` to a folder under `/tmp/` and `HN_DIR` to a folder inside it. `testguard` stops a test otherwise.
- Use an offscreen video driver or a private X server and a private PipeWire session. Never use the desktop you work on.

## Offline checks

| Test | What it proves |
| --- | --- |
| `t_parity` | Friend preferences, nested clicks, name escaping, presence, Notes to Self, stale selections, malformed sync replies, upload targets |
| `t_hvinput` | Scrolling, focus, hover rules after a page change, editing, reading order of Hebrew, Arabic and mixed text, arrow keys |
| `t_sec` | Path and address guards, certificate trust: first use on the home network, questions, changes, refusals |
| `t_speed` | Class changes in a 777-row panel without a full layout |
| `t_npv`, `t_lines`, `t_delivery`, `t_seal`, `t_dsa`, `t_e2e`, `t_e2f` | Previews, line breaks, delivery rules, encryption |

## Comparing with the web client

`t_ctl` drives the real client from the `CTL` variable and saves screenshots. Open the same channel in a browser at 1280 × 800, take the same screenshot and compare them. `t_hvlayout` writes the box of every element in a page, so the numbers can be compared with `getBoundingClientRect`.

## Calls

`t_pair` runs a call between two clients or with a browser over a slow or lossy line. `t_vcall`, `t_voice`, `t_cam` and `t_mic` cover sound and pictures. `t_turn` needs a relay.

## Deliberate differences

- File cards without a size still show their download link.
- Certificate trust follows the public key. A renewal with the same key stays trusted; the original asks again.
- Browser-only features have no counterpart: extension safe mode, web push texts, the phone page layout and the performance overlay.
