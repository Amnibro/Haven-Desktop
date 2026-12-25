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
#include <fcntl.h>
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
static int hv_errno;
static unsigned char hv_nb[2048];
static struct { DWORD id; HANDLE h; } hv_kids[256];
typedef struct { const char *cwd; int n; int f[7]; int t[7]; } hv_fa;
int *__errno_location(void) { return &hv_errno; }
static HANDLE hv_pipe(int fd) {
	intptr_t h = fd > 2 && fd < 2048 ? _get_osfhandle(fd) : -1;
	return h != -1 && h != -2 && GetFileType((HANDLE)h) == FILE_TYPE_PIPE ? (HANDLE)h : NULL;
}
static HANDLE hv_kid(DWORD id, int drop) {
	for (int i = 0; i < 256; i++) if (hv_kids[i].h && hv_kids[i].id == id) { HANDLE h = hv_kids[i].h; if (drop) hv_kids[i].h = NULL; return h; }
	return NULL;
}
int64_t hr_win_read(int32_t fd, uint64_t b, uint64_t n) {
	HANDLE h = hv_pipe(fd); DWORD have = 0, got = 0;
	char t[32768]; int r;
	if (n > sizeof(t)) n = sizeof(t);
	if (!h) { r = _read(fd, t, (unsigned)n); if (r > 0) memcpy((void *)(uintptr_t)b, t, (size_t)r); return r; }
	if (!PeekNamedPipe(h, NULL, 0, NULL, &have, NULL)) return 0;
	if (!have && hv_nb[fd]) { hv_errno = 11; return -1; }
	if (!ReadFile(h, t, have && have < n ? have : (DWORD)n, &got, NULL)) return 0;
	memcpy((void *)(uintptr_t)b, t, got);
	return (int64_t)got;
}
int64_t hr_win_write(int32_t fd, uint64_t b, uint64_t n) {
	HANDLE h = hv_pipe(fd); DWORD put = 0;
	if (!h) return _write(fd, (const void *)(uintptr_t)b, (unsigned)n);
	if (!WriteFile(h, (const void *)(uintptr_t)b, n > 65536 ? 65536 : (DWORD)n, &put, NULL)) { hv_errno = 32; return -1; }
	if (!put && n) { hv_errno = 11; return -1; }
	return (int64_t)put;
}
int hr_win_rename(const char *a, const char *b) { return MoveFileExA(a, b, MOVEFILE_REPLACE_EXISTING | MOVEFILE_COPY_ALLOWED) ? 0 : -1; }
int64_t hv_read(int32_t fd, uint64_t b, uint64_t n) __asm__("read") __attribute__((alias("hr_win_read")));
int32_t hv_close(int32_t fd) __asm__("close") __attribute__((alias("hr_win_close_or_sock")));
int64_t hv_write(int32_t fd, uint64_t b, uint64_t n) __asm__("write") __attribute__((alias("hr_win_write")));
int fcntl(int a, int b, int c) {
	HANDLE h = b == 4 ? hv_pipe(a) : NULL; DWORD m = c & 2048 ? PIPE_NOWAIT : PIPE_WAIT;
	if (!h) return -1;
	hv_nb[a] = (c & 2048) != 0;
	return SetNamedPipeHandleState(h, &m, NULL, NULL) ? 0 : -1;
}
int flock(int a, int b) {
	(void)a;
	static HANDLE mx = NULL;
	if (b & 8) { if (mx) CloseHandle(mx); mx = NULL; return 0; }
	if (!mx) {
		mx = CreateMutexA(NULL, TRUE, "Local\\HavenDesktopSingleInstance");
		if (mx && GetLastError() == ERROR_ALREADY_EXISTS) { CloseHandle(mx); mx = NULL; return -1; }
	}
	return 0;
}
int ioctl(int a, unsigned long b, void *c) { (void)a; (void)b; (void)c; return -1; }
int kill(int a, int b) {
	HANDLE h = hv_kid((DWORD)a, 0), o = h ? NULL : OpenProcess(PROCESS_TERMINATE | SYNCHRONIZE, FALSE, (DWORD)a);
	int r = (h || o) && WaitForSingleObject(h ? h : o, 0) == WAIT_TIMEOUT && (!b || TerminateProcess(h ? h : o, 1)) ? 0 : -1;
	if (o) CloseHandle(o);
	return r;
}
void *localtime_r(const void *a, void *b) { (void)a; (void)b; return NULL; }
int pipe2(int a[2], int b) { (void)b; if (_pipe(a, 262144, _O_BINARY | _O_NOINHERIT)) return -1; for (int i = 0; i < 2; i++) if (a[i] < 2048) hv_nb[a[i]] = 0; return 0; }
int poll(void *a, uint64_t b, int c) {
	WSAPOLLFD one; struct { int32_t fd; int16_t want, got; } *p = a; DWORD t0 = GetTickCount(); int hit = 0;
	for (;;) {
		for (uint64_t i = 0; i < b; i++) {
			HANDLE h = hv_pipe(p[i].fd); DWORD have = 0;
			p[i].got = 0;
			if (h) p[i].got = p[i].want & 4 ? 4 : !PeekNamedPipe(h, NULL, 0, NULL, &have, NULL) ? 16 : have ? 1 : 0;
			else { one.fd = (SOCKET)(intptr_t)p[i].fd; one.events = (SHORT)((p[i].want & 1 ? POLLRDNORM : 0) | (p[i].want & 4 ? POLLWRNORM : 0)); one.revents = 0; if (WSAPoll(&one, 1, 0) > 0) p[i].got = (int16_t)((one.revents & POLLRDNORM ? 1 : 0) | (one.revents & POLLWRNORM ? 4 : 0) | (one.revents & POLLERR ? 8 : 0) | (one.revents & POLLHUP ? 16 : 0)); }
			hit += p[i].got != 0;
		}
		if (hit || (c >= 0 && GetTickCount() - t0 >= (DWORD)c)) return hit;
		Sleep(1);
	}
}
int posix_spawn_file_actions_addchdir_np(void *a, const char *b) { ((hv_fa *)a)->cwd = b; return 0; }
int posix_spawn_file_actions_addclose(void *a, int b) { (void)a; (void)b; return 0; }
int posix_spawn_file_actions_adddup2(void *a, int b, int c) { hv_fa *f = a; if (f->n >= 7) return -1; f->f[f->n] = b; f->t[f->n++] = c; return 0; }
int posix_spawn_file_actions_destroy(void *a) { (void)a; return 0; }
int posix_spawn_file_actions_init(void *a) { memset(a, 0, sizeof(hv_fa)); return 0; }
int posix_spawnp(void *a, const char *b, void *c, void *d, void *e, void *f) {
	char **v = e, **ev = f, *line, *o, *old[7] = { 0 }; size_t n = 1; hv_fa *fa = c; int slot = 0;
	STARTUPINFOA si = { sizeof(si) }; PROCESS_INFORMATION pi; HANDLE std[3] = { NULL, NULL, NULL };
	(void)b; (void)d;
	for (int i = 0; v[i]; i++) n += strlen(v[i]) * 2 + 4;
	if (!(o = line = malloc(n))) return 12;
	for (int i = 0; v[i]; i++) {
		size_t k = 0; int bare = *v[i] && !strpbrk(v[i], " \t\n\"");
		if (i) *o++ = ' ';
		if (bare) { strcpy(o, v[i]); o += strlen(o); continue; }
		*o++ = '"';
		for (const char *s = v[i]; *s; s++) { if (*s == '\\') k++; else { if (*s == '"') while (k-- + 1 > 0) *o++ = '\\'; k = 0; } *o++ = *s; }
		while (k--) *o++ = '\\';
		*o++ = '"';
	}
	*o = 0;
	for (int i = 0; ev && ev[i] && i < 7; i++) { char *q = strchr(ev[i], 61); if (!q) continue; *q = 0; const char *was = getenv(ev[i]); old[i] = was ? _strdup(was) : NULL; SetEnvironmentVariableA(ev[i], q + 1); *q = 61; }
	if (fa && fa->n) {
		si.dwFlags = STARTF_USESTDHANDLES;
		for (int i = 0; i < fa->n; i++) if (fa->t[i] >= 0 && fa->t[i] < 3) DuplicateHandle(GetCurrentProcess(), (HANDLE)_get_osfhandle(fa->f[i]), GetCurrentProcess(), &std[fa->t[i]], 0, TRUE, DUPLICATE_SAME_ACCESS);
		si.hStdInput = std[0]; si.hStdOutput = std[1]; si.hStdError = std[2];
	}
	BOOL ok = CreateProcessA(NULL, line, NULL, NULL, fa && fa->n, CREATE_NO_WINDOW, NULL, fa ? fa->cwd : NULL, &si, &pi);
	free(line);
	for (int i = 0; ev && ev[i] && i < 7; i++) { char *q = strchr(ev[i], 61); if (!q) continue; *q = 0; SetEnvironmentVariableA(ev[i], old[i]); *q = 61; free(old[i]); }
	for (int i = 0; i < 3; i++) if (std[i]) CloseHandle(std[i]);
	if (!ok) return 2;
	CloseHandle(pi.hThread);
	for (int i = 0; i < 256; i++) if (!hv_kids[i].h || WaitForSingleObject(hv_kids[i].h, 0) == WAIT_OBJECT_0) { slot = i; if (!hv_kids[i].h) break; }
	if (hv_kids[slot].h) CloseHandle(hv_kids[slot].h);
	hv_kids[slot].h = pi.hProcess; hv_kids[slot].id = pi.dwProcessId; *(int32_t *)a = (int32_t)pi.dwProcessId;
	return 0;
}
long readlink(const char *a, char *b, unsigned long c) { (void)a; (void)b; (void)c; return -1; }
int setenv(const char *a, const char *b, int c) { if (!c && getenv(a)) return 0; SetEnvironmentVariableA(a, b); return _putenv_s(a, b); }
int unsetenv(const char *a) { SetEnvironmentVariableA(a, NULL); return _putenv_s(a, ""); }
void tzset(void) {}
int waitpid(int a, int *b, int c) {
	HANDLE h = hv_kid((DWORD)a, 0); DWORD code = 0;
	if (!h) return -1;
	if (WaitForSingleObject(h, c & 1 ? 0 : INFINITE) != WAIT_OBJECT_0) return 0;
	GetExitCodeProcess(h, &code); hv_kid((DWORD)a, 1); CloseHandle(h);
	if (b) *b = (int)(code & 255) << 8;
	return a;
}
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
