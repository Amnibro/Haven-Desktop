#!/bin/sh
# Download the GNM v4 weights Haven can cache. Does not commit them.
# Usage: tools/fetch-gnm.sh [dest-dir]
set -eu
DEST="${1:-${HAVEN_GNM_DIR:-${GNM_CACHE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/gnm/models}}}"
mkdir -p "$DEST/v4_0/tflite/glr_head_small" \
	"$DEST/v4_0/tflite/gnm_head_pca_to_openxr" \
	"$DEST/v4_0"
fetch() {
	url="$1"
	out="$2"
	sha="$3"
	if [ -f "$out" ] && printf '%s  %s\n' "$sha" "$out" | sha256sum -c - >/dev/null 2>&1; then
		echo "ok $out"
		return
	fi
	curl -fL --retry 3 -o "$out.part" "$url"
	printf '%s  %s\n' "$sha" "$out.part" | sha256sum -c -
	mv "$out.part" "$out"
	echo "saved $out"
}
fetch "https://huggingface.co/google/glr-v4/resolve/main/v4_0/tflite/glr_head_small/model.tflite" \
	"$DEST/v4_0/tflite/glr_head_small/model.tflite" \
	"3bc19356b095dd4973e9781c771eb0838787f7dc5c3e1544b56c7670d01cb174"
fetch "https://huggingface.co/google/glr-v4/resolve/main/v4_0/tflite/glr_head_small/metadata.json" \
	"$DEST/v4_0/tflite/glr_head_small/metadata.json" \
	"6e3426d4e9d84eeef0fc6fd29b00ed01ce7ea57d7da85e729a00c16bf41102b2"
fetch "https://huggingface.co/google/gnm-expression-mapper-v4/resolve/main/v4_0/tflite/gnm_head_pca_to_openxr/model.tflite" \
	"$DEST/v4_0/tflite/gnm_head_pca_to_openxr/model.tflite" \
	"3ad858ea7c74dc6f01af3a76f442717d99de555d19616254a2271d0b5df97ea1"
fetch "https://huggingface.co/google/gnm-expression-mapper-v4/resolve/main/v4_0/tflite/gnm_head_pca_to_openxr/metadata.json" \
	"$DEST/v4_0/tflite/gnm_head_pca_to_openxr/metadata.json" \
	"d331bceff88edda9d328d1fc5cb475f98cbacd958048ee989dd0df0cfb95f367"
fetch "https://huggingface.co/google/gnm-v4/resolve/main/v4_0/gnm_openxr_head.npz" \
	"$DEST/v4_0/gnm_openxr_head.npz" \
	"92b12b276fa9612c529ff58ff68847691ba31ec3551f498f8f7e32a5dc544229"
echo "GNM v4 cache is ready in $DEST"
