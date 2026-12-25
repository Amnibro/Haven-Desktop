#ifndef HAVEN_WIN_PRE_H
#define HAVEN_WIN_PRE_H
#define WIN32_LEAN_AND_MEAN
#include <winsock2.h>
#include <ws2tcpip.h>
#include <stdint.h>
#include <stddef.h>
#include <stdbool.h>
#include <io.h>
#include <stdio.h>
int hr_win_rename(const char *a, const char *b);
int64_t hr_win_read(int32_t fd, uint64_t b, uint64_t n);
int64_t hr_win_write(int32_t fd, uint64_t b, uint64_t n);
int32_t hr_win_socket(int32_t d, int32_t t, int32_t p);
int32_t hr_win_bind(int32_t fd, uint64_t a, uint32_t l);
int32_t hr_win_connect(int32_t fd, uint64_t a, uint32_t l);
int64_t hr_win_sendto(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint32_t l);
int64_t hr_win_recvfrom(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint64_t l);
int32_t hr_win_getsockname(int32_t fd, uint64_t a, uint64_t l);
int32_t hr_win_close_or_sock(int32_t fd);
#define socket hr_win_socket
#define bind hr_win_bind
#define connect hr_win_connect
#define sendto hr_win_sendto
#define recvfrom hr_win_recvfrom
#define getsockname hr_win_getsockname
#define close hr_win_close_or_sock
#define read hr_win_read
#define write hr_win_write
#define rename hr_win_rename
#endif
