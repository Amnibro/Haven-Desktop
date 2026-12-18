/* Optional TFLite hook for Haven's GNM v4 avatar.
 *
 * Build (Linux):
 *   cc -shared -fPIC -O2 -o libhaven_gnm.so native/plat/haven_gnm.c -ldl
 * Point HAVEN_GNM_LIB at that file, or leave libhaven_gnm.so on the loader
 * path. Weights are read from HAVEN_GNM_DIR, GNM_CACHE_DIR, or
 * ~/.cache/gnm/models. This file does not identify anyone: GLR landmarks and
 * the expression mapper feed blendshapes only. The mapper's eight gaze
 * outputs are cleared here; Haven fills them from the eyeball joints.
 *
 *   int haven_gnm_glr(const uint8_t *rgba, int w, int h, float *landmarks);
 *     landmarks has 729 * 2 floats (x, y in the 448 crop). Returns 1 or 0.
 *   int haven_gnm_map(const float *expr, float *blend);
 *     expr has 383 GNM v4 HEAD PCA coefficients, blend has 68 OpenXR weights.
 *     Returns 1 or 0. Channels 14..21 (eyes_look_*) are written as 0.
 */
#include <dlfcn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct TfLiteModel TfLiteModel;
typedef struct TfLiteInterpreter TfLiteInterpreter;
typedef struct TfLiteInterpreterOptions TfLiteInterpreterOptions;
typedef struct TfLiteTensor TfLiteTensor;
typedef int TfLiteStatus;

static void *lib;
static int probed;
static TfLiteModel *(*model_file)(const char *);
static void (*model_free)(TfLiteModel *);
static TfLiteInterpreterOptions *(*opt_new)(void);
static void (*opt_free)(TfLiteInterpreterOptions *);
static void (*opt_threads)(TfLiteInterpreterOptions *, int32_t);
static TfLiteInterpreter *(*interp_new)(const TfLiteModel *, const TfLiteInterpreterOptions *);
static void (*interp_free)(TfLiteInterpreter *);
static TfLiteStatus (*alloc_tensors)(TfLiteInterpreter *);
static TfLiteStatus (*invoke)(TfLiteInterpreter *);
static TfLiteTensor *(*input_tensor)(const TfLiteInterpreter *, int32_t);
static const TfLiteTensor *(*output_tensor)(const TfLiteInterpreter *, int32_t);
static int32_t (*output_count)(const TfLiteInterpreter *);
static size_t (*tensor_bytes)(const TfLiteTensor *);
static TfLiteStatus (*copy_in)(TfLiteTensor *, const void *, size_t);
static TfLiteStatus (*copy_out)(const TfLiteTensor *, void *, size_t);

static TfLiteInterpreter *glr;
static TfLiteInterpreter *mapper;
static TfLiteModel *glr_model;
static TfLiteModel *map_model;

static int bind_api(void) {
	if (probed) return lib != NULL;
	probed = 1;
	lib = dlopen("libtensorflowlite_c.so", RTLD_NOW | RTLD_LOCAL);
	if (!lib) lib = dlopen("libtensorflowlite_c.so.2", RTLD_NOW | RTLD_LOCAL);
	if (!lib) return 0;
#define SYM(field, name) do { *(void **)(&field) = dlsym(lib, name); if (!(field)) { dlclose(lib); lib = NULL; return 0; } } while (0)
	SYM(model_file, "TfLiteModelCreateFromFile");
	SYM(model_free, "TfLiteModelDelete");
	SYM(opt_new, "TfLiteInterpreterOptionsCreate");
	SYM(opt_free, "TfLiteInterpreterOptionsDelete");
	SYM(opt_threads, "TfLiteInterpreterOptionsSetNumThreads");
	SYM(interp_new, "TfLiteInterpreterCreate");
	SYM(interp_free, "TfLiteInterpreterDelete");
	SYM(alloc_tensors, "TfLiteInterpreterAllocateTensors");
	SYM(invoke, "TfLiteInterpreterInvoke");
	SYM(input_tensor, "TfLiteInterpreterGetInputTensor");
	SYM(output_tensor, "TfLiteInterpreterGetOutputTensor");
	SYM(output_count, "TfLiteInterpreterGetOutputTensorCount");
	SYM(tensor_bytes, "TfLiteTensorByteSize");
	SYM(copy_in, "TfLiteTensorCopyFromBuffer");
	SYM(copy_out, "TfLiteTensorCopyToBuffer");
#undef SYM
	return 1;
}

static void cache_root(char *out, size_t n) {
	const char *e = getenv("HAVEN_GNM_DIR");
	if (!e || !e[0]) e = getenv("GNM_CACHE_DIR");
	if (e && e[0]) { snprintf(out, n, "%s", e); return; }
	const char *x = getenv("XDG_CACHE_HOME");
	if (x && x[0]) { snprintf(out, n, "%s/gnm/models", x); return; }
	const char *h = getenv("HOME");
	if (!h || !h[0]) h = "/tmp";
	snprintf(out, n, "%s/.cache/gnm/models", h);
}

static int first_file(char *out, size_t n, const char *const *rels) {
	char root[1024];
	cache_root(root, sizeof root);
	for (int i = 0; rels[i]; i++) {
		snprintf(out, n, "%s/%s", root, rels[i]);
		FILE *f = fopen(out, "rb");
		if (f) { fclose(f); return 1; }
	}
	out[0] = 0;
	return 0;
}

static TfLiteInterpreter *open_model(const char *path, TfLiteModel **kept) {
	TfLiteModel *model = model_file(path);
	if (!model) return NULL;
	TfLiteInterpreterOptions *opt = opt_new();
	if (!opt) { model_free(model); return NULL; }
	opt_threads(opt, 2);
	TfLiteInterpreter *it = interp_new(model, opt);
	opt_free(opt);
	if (!it || alloc_tensors(it) != 0) {
		if (it) interp_free(it);
		model_free(model);
		return NULL;
	}
	*kept = model;
	return it;
}

static void rgb448(const uint8_t *rgba, int w, int h, uint8_t *dst) {
	if (w < 1) w = 1;
	if (h < 1) h = 1;
	for (int y = 0; y < 448; y++) {
		int sy = y * h / 448;
		if (sy >= h) sy = h - 1;
		for (int x = 0; x < 448; x++) {
			int sx = x * w / 448;
			if (sx >= w) sx = w - 1;
			const uint8_t *p = rgba + ((size_t)sy * (size_t)w + (size_t)sx) * 4u;
			uint8_t *d = dst + ((size_t)y * 448u + (size_t)x) * 3u;
			d[0] = p[0];
			d[1] = p[1];
			d[2] = p[2];
		}
	}
}

int haven_gnm_glr(const uint8_t *rgba, int w, int h, float *landmarks) {
	static int ready;
	if (!rgba || !landmarks || w < 2 || h < 2) return 0;
	if (!bind_api()) return 0;
	if (!ready) {
		ready = 1;
		const char *rels[] = {"glr_head_small.tflite", "v4_0/tflite/glr_head_small/model.tflite", NULL};
		char path[1200];
		if (first_file(path, sizeof path, rels)) glr = open_model(path, &glr_model);
	}
	if (!glr) return 0;
	TfLiteTensor *in = input_tensor(glr, 0);
	if (!in || tensor_bytes(in) != 448u * 448u * 3u) return 0;
	uint8_t *rgb = (uint8_t *)malloc(448u * 448u * 3u);
	if (!rgb) return 0;
	rgb448(rgba, w, h, rgb);
	TfLiteStatus st = copy_in(in, rgb, 448u * 448u * 3u);
	free(rgb);
	if (st != 0 || invoke(glr) != 0) return 0;
	int n = output_count(glr);
	for (int i = 0; i < n; i++) {
		const TfLiteTensor *t = output_tensor(glr, i);
		if (t && tensor_bytes(t) == 729u * 2u * sizeof(float)) {
			if (copy_out(t, landmarks, 729u * 2u * sizeof(float)) == 0) return 1;
		}
	}
	return 0;
}

int haven_gnm_map(const float *expr, float *blend) {
	static int ready;
	if (!expr || !blend) return 0;
	if (!bind_api()) return 0;
	if (!ready) {
		ready = 1;
		const char *rels[] = {"gnm_head_pca_to_openxr.tflite", "v4_0/tflite/gnm_head_pca_to_openxr/model.tflite", NULL};
		char path[1200];
		if (first_file(path, sizeof path, rels)) mapper = open_model(path, &map_model);
	}
	if (!mapper) return 0;
	TfLiteTensor *in = input_tensor(mapper, 0);
	if (!in || tensor_bytes(in) != 383u * sizeof(float)) return 0;
	if (copy_in(in, expr, 383u * sizeof(float)) != 0 || invoke(mapper) != 0) return 0;
	const TfLiteTensor *out = output_tensor(mapper, 0);
	if (!out || tensor_bytes(out) != 68u * sizeof(float)) return 0;
	if (copy_out(out, blend, 68u * sizeof(float)) != 0) return 0;
	for (int i = 14; i <= 21; i++) blend[i] = 0.0f;
	return 1;
}
