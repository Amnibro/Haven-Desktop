#ifndef HAVEN_MAC_PRE_H
#define HAVEN_MAC_PRE_H
#include <stdint.h>
#include <stddef.h>
#include <stdbool.h>
#include <unistd.h>
#include <sys/socket.h>
int32_t hr_mac_socket(int32_t d, int32_t t, int32_t p);
int32_t hr_mac_bind(int32_t fd, uint64_t a, uint32_t l);
int32_t hr_mac_connect(int32_t fd, uint64_t a, uint32_t l);
int64_t hr_mac_sendto(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint32_t l);
int64_t hr_mac_recvfrom(int32_t fd, uint64_t b, uint64_t n, int32_t f, uint64_t a, uint64_t l);
int32_t hr_mac_getsockname(int32_t fd, uint64_t a, uint64_t l);
int64_t hr_mac_readlink(uint64_t p, uint64_t b, uint64_t n);
#define socket hr_mac_socket
#define bind hr_mac_bind
#define connect hr_mac_connect
#define sendto hr_mac_sendto
#define recvfrom hr_mac_recvfrom
#define getsockname hr_mac_getsockname
#define readlink(p, b, n) hr_mac_readlink((uint64_t)(uintptr_t)(p), (uint64_t)(uintptr_t)(b), (uint64_t)(n))
#endif
