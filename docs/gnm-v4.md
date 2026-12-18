# GNM v4 avatar

Haven Desktop can animate a 3D head from the local camera during a call. The tracker is Google's GNM v4 head suite, used only for expression. It does not identify a person, store a face template, or put an identity code on the wire.

## What runs

| Piece | Role | About |
| --- | --- | --- |
| [GLR-Small](https://huggingface.co/google/glr-v4) | 729 facial and tongue landmarks from a 448×448 crop | TFLite, about 33 MB |
| [OpenXR expression mapper v4](https://huggingface.co/google/gnm-expression-mapper-v4) | 383 GNM v4 HEAD expression coefficients to 68 OpenXR blendshapes | TFLite, 2.58 MiB |
| [GNM OpenXR head](https://huggingface.co/google/gnm-v4) `gnm_openxr_head.npz` | Mesh posed by those 68 blendshapes | About 33 MB |
| [GMR](https://huggingface.co/google/gmr-v4) | Full image-to-mesh regressor | Not loaded. It is about 1.87 GB and is not part of this desktop path |

The eight `eyes_look_*` mapper outputs are always 0. Haven fills them from the `left_eye` and `right_eye` joints (axis-angle), using the same angles as Google's `EyeLookConverter`: 15° up, 30° down, 30° in, 35° out, and the lid damping above an eye-close of 0.5. Joint order in the OpenXR head is `neck`, `head`, `left_eye`, `right_eye`.

Source and license: [github.com/google/GNM](https://github.com/google/GNM), Apache-2.0, plus the four Hugging Face repos above. See `NOTICE`.

## Weights

Weights are not in git. `tools/fetch-gnm.sh` downloads the three files Haven checks and verifies SHA-256. The cache directory is the first of:

1. `HAVEN_GNM_DIR`
2. `GNM_CACHE_DIR`
3. `$XDG_CACHE_HOME/gnm/models`
4. `~/.cache/gnm/models`

Either the upstream layout (`v4_0/tflite/.../model.tflite`, `v4_0/gnm_openxr_head.npz`) or these flat names in that directory are accepted:

- `glr_head_small.tflite`
- `gnm_head_pca_to_openxr.tflite`
- `gnm_openxr_head.npz`

A file is used only when its SHA-256 matches the v4 release. A missing or different file is ignored.

## Calls

Turning the camera on (`vid == 1`) binds the cache and, for each camera frame, updates `Call.face`. Peers receive a 100-byte packet on RTP payload type 118, beside the existing video:

| Bytes | Contents |
| --- | --- |
| 0–3 | `GNM4` |
| 4 | version `1` |
| 5 | flags: camera, geometric fallback, predictor, weights present |
| 6–7 | sequence |
| 8–75 | 68 blendshapes, 0–255 |
| 76–99 | 4 joints × 3 axis-angle values, milliradians, little-endian int16 |

There is no identity vector and no image in the packet. On an end-to-end encrypted call the packet is sealed with the same key as the audio. Screen share does not drive the face. With no camera frame, the head stays neutral.

The voice window shows whether the avatar is using GNM v4, the camera fallback, or is idle.

## Predictor hook

`native/src/gnm.he` is the avatar state. TFLite is optional. Build the hook and point Haven at it:

```bash
cc -shared -fPIC -O2 -o libhaven_gnm.so native/plat/haven_gnm.c -ldl
export HAVEN_GNM_LIB="$PWD/libhaven_gnm.so"
```

The shared library dlopens `libtensorflowlite_c.so` when that library is installed. It exports:

- `haven_gnm_glr(rgba, w, h, landmarks)` — GLR-Small, 729×2 floats
- `haven_gnm_map(expr, blend)` — mapper, 383 floats in, 68 floats out, gaze channels cleared

Without the library, or if a model file is absent, Haven estimates expression from the frame (or from landmarks, once GLR is available) and still runs the joint gaze step. That path is what `native/src/t_gnm.he` checks.

## Test

```bash
HC_LIB=<helium>/hc/lib <helium>/build/hcn build native/src/t_gnm.he -o /tmp/t_gnm
/tmp/t_gnm
```
