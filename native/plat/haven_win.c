#define WIN32_LEAN_AND_MEAN
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <wincrypt.h>
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <io.h>
static void haven_win_roots(void) {
	if (getenv("SSL_CERT_FILE")) return;
	char td[MAX_PATH], path[MAX_PATH], env[MAX_PATH + 32];
	DWORD n = GetTempPathA(MAX_PATH, td);
	if (!n || n >= MAX_PATH - 24) return;
	snprintf(path, sizeof(path), "%shaven-win-roots.pem", td);
	HCERTSTORE st = CertOpenSystemStoreA(0, "ROOT");
	if (!st) return;
	FILE *fp = fopen(path, "wb");
	if (!fp) { CertCloseStore(st, 0); return; }
	PCCERT_CONTEXT c = NULL;
	int cnt = 0;
	while ((c = CertEnumCertificatesInStore(st, c)) != NULL) {
		DWORD bl = 0;
		if (CryptBinaryToStringA(c->pbCertEncoded, c->cbCertEncoded, CRYPT_STRING_BASE64HEADER, NULL, &bl) && bl > 0) {
			char *buf = (char *)malloc(bl + 1);
			if (buf) {
				if (CryptBinaryToStringA(c->pbCertEncoded, c->cbCertEncoded, CRYPT_STRING_BASE64HEADER, buf, &bl)) { fwrite(buf, 1, bl, fp); cnt++; }
				free(buf);
			}
		}
	}
	fclose(fp);
	CertCloseStore(st, 0);
	if (cnt > 0) { snprintf(env, sizeof(env), "SSL_CERT_FILE=%s", path); _putenv(env); }
}
__attribute__((constructor)) static void haven_win_boot(void) {
	WSADATA wd;
	WSAStartup(MAKEWORD(2, 2), &wd);
	haven_win_roots();
	HMODULE vk = getenv("SDL_GPU_DRIVER") ? NULL : LoadLibraryA("vulkan-1.dll");
	if (vk) { _putenv("SDL_GPU_DRIVER=vulkan"); FreeLibrary(vk); }
	if (!getenv("SDL_WINDOWS_INTRESOURCE_ICON")) _putenv("SDL_WINDOWS_INTRESOURCE_ICON=1");
	if (!getenv("SDL_WINDOWS_INTRESOURCE_ICON_SMALL")) _putenv("SDL_WINDOWS_INTRESOURCE_ICON_SMALL=1");
	if (!getenv("SDL_MOUSE_FOCUS_CLICKTHROUGH")) _putenv("SDL_MOUSE_FOCUS_CLICKTHROUGH=1");
}
int32_t hr_win_socket(int32_t d, int32_t t, int32_t p) {
	int nb = (t & 2048) != 0;
	SOCKET s = socket(d, t & ~(2048 | 524288), p);
	if (s == INVALID_SOCKET) return -1;
	if (nb) { u_long on = 1; ioctlsocket(s, FIONBIO, &on); }
	return (int32_t)s;
}
int32_t hr_win_bind(int32_t fd, uint64_t a, uint32_t l) { return bind((SOCKET)(intptr_t)fd, (const struct sockaddr *)(uintptr_t)a, (int)l); }
int32_t hr_win_connect(int32_t fd, uint64_t a, uint32_t l) { return connect((SOCKET)(intptr_t)fd, (const struct sockaddr *)(uintptr_t)a, (int)l); }
int64_t hr_win_sendto(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint32_t l) { return (int64_t)sendto((SOCKET)(intptr_t)fd, (const char *)(uintptr_t)b, (int)n, f & ~64, (const struct sockaddr *)(uintptr_t)a, (int)l); }
int64_t hr_win_recvfrom(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint32_t l) {
	uint32_t *lp = (uint32_t *)(uintptr_t)l;
	int sl = lp ? (int)*lp : 0;
	int r = recvfrom((SOCKET)(intptr_t)fd, (char *)(uintptr_t)b, (int)n, f & ~64, (struct sockaddr *)(uintptr_t)a, lp ? &sl : NULL);
	if (lp) *lp = (uint32_t)sl;
	return (int64_t)r;
}
int32_t hr_win_getsockname(int32_t fd, uint64_t a, uint32_t l) {
	uint32_t *lp = (uint32_t *)(uintptr_t)l;
	int sl = lp ? (int)*lp : 0;
	int r = getsockname((SOCKET)(intptr_t)fd, (struct sockaddr *)(uintptr_t)a, lp ? &sl : NULL);
	if (lp) *lp = (uint32_t)sl;
	return r;
}
int32_t hr_win_close_or_sock(int32_t fd) {
	int ty = 0; int tl = (int)sizeof(ty);
	if (getsockopt((SOCKET)(intptr_t)fd, SOL_SOCKET, SO_TYPE, (char *)&ty, &tl) == 0) return closesocket((SOCKET)(intptr_t)fd);
	return _close(fd);
}
int __errno_location(void) { return 0; }
int fcntl(int a, int b, int c) { (void)a; (void)b; (void)c; return -1; }
int flock(int a, int b) {
	(void)a; (void)b;
	static HANDLE mx = NULL;
	if (!mx) {
		mx = CreateMutexA(NULL, TRUE, "Local\\HavenDesktopSingleInstance");
		if (mx && GetLastError() == ERROR_ALREADY_EXISTS) { CloseHandle(mx); mx = NULL; return -1; }
	}
	return 0;
}
int ioctl(int a, unsigned long b, void *c) { (void)a; (void)b; (void)c; return -1; }
int kill(int a, int b) { (void)a; (void)b; return -1; }
void *localtime_r(const void *a, void *b) { (void)a; (void)b; return NULL; }
int pipe2(int a[2], int b) { (void)a; (void)b; return -1; }
int poll(void *a, unsigned long b, int c) { (void)a; (void)b; (void)c; return -1; }
int posix_spawn_file_actions_addchdir_np(void *a, const char *b) { (void)a; (void)b; return -1; }
int posix_spawn_file_actions_addclose(void *a, int b) { (void)a; (void)b; return -1; }
int posix_spawn_file_actions_adddup2(void *a, int b, int c) { (void)a; (void)b; (void)c; return -1; }
int posix_spawn_file_actions_destroy(void *a) { (void)a; return -1; }
int posix_spawn_file_actions_init(void *a) { (void)a; return -1; }
int posix_spawnp(void *a, const char *b, void *c, void *d, void *e, void *f) { (void)a; (void)b; (void)c; (void)d; (void)e; (void)f; return -1; }
long readlink(const char *a, char *b, unsigned long c) { (void)a; (void)b; (void)c; return -1; }
int setenv(const char *a, const char *b, int c) { (void)a; (void)b; (void)c; return -1; }
int unsetenv(const char *a) { (void)a; return -1; }
void tzset(void) {}
int waitpid(int a, int *b, int c) { (void)a; (void)b; (void)c; return -1; }
void *FcCharSetCreate(void) { return NULL; }
int FcCharSetAddChar(void *a, unsigned int b) { (void)a; (void)b; return 0; }
void FcCharSetDestroy(void *a) { (void)a; }
int FcCharSetHasChar(void *a, unsigned int b) { (void)a; (void)b; return 0; }
int FcConfigSubstitute(void *a, void *b, int c) { (void)a; (void)b; (void)c; return 0; }
void FcDefaultSubstitute(void *a) { (void)a; }
void *FcFontMatch(void *a, void *b, void *c) { (void)a; (void)b; (void)c; return NULL; }
void *FcFontSort(void *a, void *b, int c, void *d, void *e) { (void)a; (void)b; (void)c; (void)d; (void)e; return NULL; }
void *FcPatternCreate(void) { return NULL; }
void FcPatternDestroy(void *a) { (void)a; }
int FcPatternAddBool(void *a, const char *b, int c) { (void)a; (void)b; (void)c; return 0; }
int FcPatternAddCharSet(void *a, const char *b, void *c) { (void)a; (void)b; (void)c; return 0; }
int FcPatternAddInteger(void *a, const char *b, int c) { (void)a; (void)b; (void)c; return 0; }
int FcPatternAddString(void *a, const char *b, const void *c) { (void)a; (void)b; (void)c; return 0; }
int FcPatternGetBool(void *a, const char *b, int c, void *d) { (void)a; (void)b; (void)c; (void)d; return 1; }
int FcPatternGetCharSet(void *a, const char *b, int c, void *d) { (void)a; (void)b; (void)c; (void)d; return 1; }
int FcPatternGetInteger(void *a, const char *b, int c, void *d) { (void)a; (void)b; (void)c; (void)d; return 1; }
int FcPatternGetString(void *a, const char *b, int c, void *d) { (void)a; (void)b; (void)c; (void)d; return 1; }
int FcPatternGetWithBinding(void *a, const char *b, int c, void *d, void *e) { (void)a; (void)b; (void)c; (void)d; (void)e; return 1; }
void *dlopen(const char *p, int f) { (void)f; return p ? (void *)LoadLibraryA(p) : (void *)GetModuleHandleA(NULL); }
void *dlsym(void *h, const char *s) { return (h && s) ? (void *)GetProcAddress((HMODULE)h, s) : NULL; }
