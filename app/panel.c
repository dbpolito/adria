#include <stdint.h>
#include <string.h>

#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#else
#include <fcntl.h>
#include <sys/file.h>
#include <unistd.h>
#endif

// One overlay worker per process. An OS lock releases automatically on
// close, expiry, replacement or crash, even while the MCP parent is idle.
int32_t adria_panel_focus(const uint8_t *key, size_t len, int32_t expand) {
    static int owns;
    if (!len || len >= 4096) return 1;
    if (owns && expand) return 1;
    char name[4096];
    memcpy(name, key, len);
    name[len] = 0;
#ifdef _WIN32
    static HANDLE mutex;
    if (!mutex) mutex = CreateMutexA(NULL, FALSE, name);
    if (!mutex) return 1;
    if (!owns) {
        DWORD status = WaitForSingleObject(mutex, 0);
        if (status != WAIT_OBJECT_0 && status != WAIT_ABANDONED) return 0;
    }
    if (!expand) ReleaseMutex(mutex);
#else
    static int fd = -1;
    if (fd < 0) fd = open(name, O_RDWR | O_CLOEXEC | O_NOFOLLOW);
    if (fd < 0) return 1;
    if (!owns && flock(fd, (expand ? LOCK_EX : LOCK_SH) | LOCK_NB) != 0) return 0;
    if (!expand) flock(fd, LOCK_UN);
#endif
    owns = expand;
    return 1;
}
