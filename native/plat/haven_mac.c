#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <mach-o/dyld.h>
int32_t hr_mac_socket(int32_t d, int32_t t, int32_t p) {
	int nb = (t & 2048) != 0;
	int clo = (t & 524288) != 0;
	int fd = socket(d, t & ~(2048 | 524288), p);
	if (fd >= 0 && nb) {
		int fl = fcntl(fd, F_GETFL, 0);
		if (fl >= 0) fcntl(fd, F_SETFL, fl | O_NONBLOCK);
	}
	if (fd >= 0 && clo) fcntl(fd, F_SETFD, FD_CLOEXEC);
	return fd;
}
static const struct sockaddr *fix_sa(uint64_t a, uint32_t l, struct sockaddr_in *tmp) {
	const unsigned char *b = (const unsigned char *)(uintptr_t)a;
	if (b && l == 16 && b[0] == 2 && b[1] == 0) {
		memcpy(tmp, b, 16);
		tmp->sin_len = 16;
		tmp->sin_family = AF_INET;
		return (const struct sockaddr *)tmp;
	}
	return (const struct sockaddr *)(uintptr_t)a;
}
int32_t hr_mac_bind(int32_t fd, uint64_t a, uint32_t l) {
	struct sockaddr_in tmp;
	return bind(fd, fix_sa(a, l, &tmp), l);
}
int32_t hr_mac_connect(int32_t fd, uint64_t a, uint32_t l) {
	struct sockaddr_in tmp;
	return connect(fd, fix_sa(a, l, &tmp), l);
}
int64_t hr_mac_sendto(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint32_t l) {
	struct sockaddr_in tmp;
	int mf = (f & 64) ? ((f & ~64) | MSG_DONTWAIT) : f;
	return (int64_t)sendto(fd, (const void *)(uintptr_t)b, (size_t)n, mf, fix_sa(a, l, &tmp), l);
}
int64_t hr_mac_recvfrom(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint64_t l) {
	int mf = (f & 64) ? ((f & ~64) | MSG_DONTWAIT) : f;
	uint32_t *lp = (uint32_t *)(uintptr_t)l;
	socklen_t sl = lp ? (socklen_t)*lp : 0;
	ssize_t r = recvfrom(fd, (void *)(uintptr_t)b, (size_t)n, mf, (struct sockaddr *)(uintptr_t)a, lp ? &sl : NULL);
	if (lp) *lp = (uint32_t)sl;
	return (int64_t)r;
}
int32_t hr_mac_getsockname(int32_t fd, uint64_t a, uint64_t l) {
	uint32_t *lp = (uint32_t *)(uintptr_t)l;
	socklen_t sl = lp ? (socklen_t)*lp : 0;
	int r = getsockname(fd, (struct sockaddr *)(uintptr_t)a, lp ? &sl : NULL);
	if (lp) *lp = (uint32_t)sl;
	return r;
}
int64_t hr_mac_readlink(uint64_t p, uint64_t b, uint64_t n) {
	const char *ps = (const char *)(uintptr_t)p;
	char *bs = (char *)(uintptr_t)b;
	if (ps && !strcmp(ps, "/proc/self/exe")) {
		uint32_t sz = (uint32_t)n;
		if (_NSGetExecutablePath(bs, &sz) == 0) return (int64_t)strlen(bs);
		return -1;
	}
	return (int64_t)readlink(ps, bs, (size_t)n);
}
int pipe2(int fds[2], int flags) {
	if (pipe(fds) != 0) return -1;
	if (flags & 524288) {
		fcntl(fds[0], F_SETFD, FD_CLOEXEC);
		fcntl(fds[1], F_SETFD, FD_CLOEXEC);
	}
	if (flags & 2048) {
		fcntl(fds[0], F_SETFL, O_NONBLOCK);
		fcntl(fds[1], F_SETFL, O_NONBLOCK);
	}
	return 0;
}
int SystemFunction036(void *b, unsigned long n) { (void)b; (void)n; return 0; }
int WSAStartup(unsigned short v, void *d) { (void)v; (void)d; return -1; }
int WSAPoll(void *f, unsigned long n, int t) { (void)f; (void)n; (void)t; return -1; }
int closesocket(int s) { (void)s; return -1; }
int ioctlsocket(int s, long c, unsigned long *a) { (void)s; (void)c; (void)a; return -1; }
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
