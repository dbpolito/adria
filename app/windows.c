#define WIN32_LEAN_AND_MEAN
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <commdlg.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>
#include <wincred.h>
#include <shellapi.h>

static HICON app_icon(int size) {
    return (HICON)LoadImageW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(101),
                             IMAGE_ICON, size, size, LR_SHARED);
}

void adria_set_icon(void) {
    HWND window = GetActiveWindow();
    if (!window) return;
    SendMessageW(window, WM_SETICON, ICON_BIG, (LPARAM)app_icon(GetSystemMetrics(SM_CXICON)));
    SendMessageW(window, WM_SETICON, ICON_SMALL, (LPARAM)app_icon(GetSystemMetrics(SM_CXSMICON)));
}

static NOTIFYICONDATAW tray;
static void remove_tray(void) { Shell_NotifyIconW(NIM_DELETE, &tray); }
static int tray_event;
static LRESULT CALLBACK tray_proc(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    if (msg == WM_APP + 1) {
        if (lp == WM_LBUTTONUP) tray_event = 1;
        if (lp == WM_RBUTTONUP) {
            POINT p;
            GetCursorPos(&p);
            HMENU menu = CreatePopupMenu();
            AppendMenuW(menu, MF_STRING, 2, L"Quit Adria");
            SetForegroundWindow(hwnd);
            tray_event = TrackPopupMenu(menu, TPM_RETURNCMD | TPM_RIGHTBUTTON, p.x, p.y, 0, hwnd, NULL);
            DestroyMenu(menu);
        }
        return 0;
    }
    return DefWindowProcW(hwnd, msg, wp, lp);
}

int32_t adria_tray_open(const uint8_t *mark, size_t len) {
    WNDCLASSW wc = {0};
    wc.lpfnWndProc = tray_proc;
    wc.hInstance = GetModuleHandleW(NULL);
    wc.lpszClassName = L"AdriaTray";
    if (!RegisterClassW(&wc)) return 0;
    tray.cbSize = sizeof(tray);
    tray.hWnd = CreateWindowExW(0, wc.lpszClassName, L"Adria", 0, 0, 0, 0, 0,
        HWND_MESSAGE, NULL, wc.hInstance, NULL);
    if (!tray.hWnd) return 0;
    tray.uID = 1;
    tray.hIcon = app_icon(GetSystemMetrics(SM_CXSMICON));
    if (!tray.hIcon) tray.hIcon = LoadIconW(NULL, IDI_APPLICATION);
    wcscpy(tray.szTip, L"Adria");
    wcscpy(tray.szInfoTitle, L"Adria");
    tray.dwInfoFlags = NIIF_INFO;
    tray.uFlags = NIF_ICON | NIF_TIP | NIF_MESSAGE;
    tray.uCallbackMessage = WM_APP + 1;
    atexit(remove_tray);
    return Shell_NotifyIconW(NIM_ADD, &tray);
}

int32_t adria_tray_poll(void) {
    int event = tray_event;
    tray_event = 0;
    return event;
}

void adria_notify(const uint8_t *text, size_t len) {
    if (!tray.hWnd) {
        tray.cbSize = sizeof(tray);
        tray.hWnd = CreateWindowExW(0, L"STATIC", L"Adria", 0, 0, 0, 0, 0,
            HWND_MESSAGE, NULL, GetModuleHandleW(NULL), NULL);
        if (!tray.hWnd) return;
        tray.uID = 1;
        tray.hIcon = app_icon(GetSystemMetrics(SM_CXSMICON));
        if (!tray.hIcon) tray.hIcon = LoadIconW(NULL, IDI_APPLICATION);
        wcscpy(tray.szTip, L"Adria");
        wcscpy(tray.szInfoTitle, L"Adria");
        tray.dwInfoFlags = NIIF_INFO;
        atexit(remove_tray);
    }
    int n = MultiByteToWideChar(CP_UTF8, 0, (const char *)text, (int)len, tray.szInfo, 255);
    if (!n) return;
    tray.szInfo[n] = 0;
    tray.uFlags = NIF_ICON | NIF_TIP | NIF_INFO | (tray.uCallbackMessage ? NIF_MESSAGE : 0);
    if (!Shell_NotifyIconW(NIM_MODIFY, &tray)) Shell_NotifyIconW(NIM_ADD, &tray);
}

int32_t adria_vault(int32_t op, const uint8_t *key, size_t n, const uint8_t *value, size_t len,
                    uint8_t *out, size_t cap) {
    if (n != 64 || len > CRED_MAX_CREDENTIAL_BLOB_SIZE) return -1;
    char target[80] = "Adria/MCP/";
    memcpy(target + strlen(target), key, n);
    if (op == 0) {
        PCREDENTIALA c = NULL;
        if (!CredReadA(target, CRED_TYPE_GENERIC, 0, &c))
            return GetLastError() == ERROR_NOT_FOUND ? 0 : -1;
        int32_t size = c->CredentialBlobSize <= cap ? (int32_t)c->CredentialBlobSize : -1;
        if (size > 0) memcpy(out, c->CredentialBlob, size);
        CredFree(c);
        return size;
    }
    if (op == 2) return CredDeleteA(target, CRED_TYPE_GENERIC, 0) || GetLastError() == ERROR_NOT_FOUND ? 0 : -1;
    CREDENTIALA c = {0};
    c.Type = CRED_TYPE_GENERIC;
    c.TargetName = target;
    c.CredentialBlob = (LPBYTE)value;
    c.CredentialBlobSize = (DWORD)len;
    c.Persist = CRED_PERSIST_LOCAL_MACHINE;
    return CredWriteA(&c, 0) ? 0 : -1;
}

// The Win32 host uses system decorations and routes wheel zoom to Blood.
float adria_titlebar_left(void) { return 0; }
float adria_titlebar_height(void) { return 52; }
float adria_pinch(void) { return 1; }
void adria_resize_cursor(int32_t enabled) {
    static HCURSOR previous;
    HCURSOR diagonal = LoadCursorW(NULL, IDC_SIZENWSE);
    if (enabled && GetCursor() != diagonal) previous = SetCursor(diagonal);
    if (!enabled && previous) {
        if (GetCursor() == diagonal) SetCursor(previous);
        previous = NULL;
    }
}

int32_t adria_executable(uint8_t *out, size_t cap) {
    WCHAR exe[32768];
    DWORD n = GetModuleFileNameW(NULL, exe, ARRAYSIZE(exe));
    if (!n || n >= ARRAYSIZE(exe)) return 0;
    return WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, exe, (int)n,
                               (char *)out, (int)cap, NULL, NULL);
}

static int encode(const WCHAR *text, uint8_t *out, size_t cap) {
    int len = (int)wcslen(text);
    if (!len) return 0;
    int size = WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, text, len, NULL, 0, NULL, NULL);
    if (!size) return -1;
    if ((size_t)size > cap) return -2;
    return WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, text, len,
                               (char *)out, size, NULL, NULL) ? size : -1;
}

static int choose_files(HWND owner, int limit, uint8_t *out, size_t cap) {
    WCHAR paths[32768] = {0};
    OPENFILENAMEW picker = {0};
    picker.lStructSize = sizeof(picker);
    picker.hwndOwner = owner;
    picker.lpstrTitle = L"Add filenames to canvas and future OpenCode requests";
    picker.lpstrFile = paths;
    picker.nMaxFile = ARRAYSIZE(paths);
    picker.Flags = OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_NOCHANGEDIR |
                   (limit > 1 ? OFN_ALLOWMULTISELECT : 0);
    if (!GetOpenFileNameW(&picker)) return -1;
    // Explorer returns either a single absolute path or directory\0name\0name\0\0.
    WCHAR *name = paths + picker.nFileOffset;
    size_t used = 0;
    while (*name && limit--) {
        if (used) {
            if (cap - used < 2) return -2;
            memcpy(out + used, ", ", 2);
            used += 2;
        }
        int size = encode(name, out + used, cap - used);
        if (size < 0) return size;
        used += size;
        name += wcslen(name) + 1;
    }
    return (int)used;
}

typedef struct {
    const WCHAR *title;
    WCHAR *initial;
    uint8_t *out;
    size_t cap;
    int result;
} Editor;

static HWND control(HWND dialog, const WCHAR *type, const WCHAR *label, DWORD style,
                    int id, int x, int y, int w, int h) {
    RECT rect = {x, y, x + w, y + h};
    MapDialogRect(dialog, &rect);
    HWND child = CreateWindowExW(0, type, label, WS_CHILD | WS_VISIBLE | style,
        rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top,
        dialog, (HMENU)(INT_PTR)id, GetModuleHandleW(NULL), NULL);
    SendMessageW(child, WM_SETFONT, (WPARAM)GetStockObject(DEFAULT_GUI_FONT), TRUE);
    return child;
}

static INT_PTR CALLBACK edit_proc(HWND dialog, UINT msg, WPARAM wp, LPARAM lp) {
    if (msg == WM_INITDIALOG) {
        Editor *e = (Editor *)lp;
        SetWindowLongPtrW(dialog, DWLP_USER, lp);
        SetWindowTextW(dialog, e->title);
        control(dialog, L"STATIC", L"Applied text is included in future OpenCode requests.",
                0, 0, 8, 6, 300, 12);
        HWND field = control(dialog, L"EDIT", L"", WS_TABSTOP | WS_BORDER | WS_VSCROLL |
            ES_MULTILINE | ES_WANTRETURN | ES_AUTOVSCROLL, 100, 8, 21, 304, 152);
        SendMessageW(field, EM_SETLIMITTEXT, e->cap * 2, 0);
        if (!field || !SetWindowTextW(field, e->initial)) {
            EndDialog(dialog, IDCANCEL);
            return TRUE;
        }
        control(dialog, L"BUTTON", L"Cancel", WS_TABSTOP, IDCANCEL, 205, 180, 50, 15);
        control(dialog, L"BUTTON", L"Apply", WS_TABSTOP | BS_DEFPUSHBUTTON, IDOK, 262, 180, 50, 15);
        SetFocus(field);
        return FALSE;
    }
    if (msg != WM_COMMAND) return FALSE;
    if (LOWORD(wp) == IDCANCEL) {
        EndDialog(dialog, IDCANCEL);
        return TRUE;
    }
    if (LOWORD(wp) != IDOK) return FALSE;
    Editor *e = (Editor *)GetWindowLongPtrW(dialog, DWLP_USER);
    HWND field = GetDlgItem(dialog, 100);
    int len = GetWindowTextLengthW(field);
    WCHAR *text = calloc((size_t)len + 1, sizeof(WCHAR));
    if (text && GetWindowTextW(field, text, len + 1) == len) {
        WCHAR *dst = text;
        for (WCHAR *p = text; *p; p++) {
            if (*p != L'\r' || p[1] != L'\n') *dst++ = *p;
        }
        *dst = 0;
        e->result = encode(text, e->out, e->cap);
    }
    free(text);
    EndDialog(dialog, IDOK);
    return TRUE;
}

int32_t adria_document(const uint8_t *kind, size_t kl, const uint8_t *value, size_t vl,
                       uint8_t *out, size_t cap) {
    HWND owner = GetActiveWindow();
#define MODE(s) (kl == sizeof(s) - 1 && !memcmp(kind, s, kl))
    if (MODE("gallery")) return choose_files(owner, 9, out, cap);
    if (MODE("compare")) return choose_files(owner, 2, out, cap);
    if (MODE("image") || MODE("pdf") || MODE("audio") || MODE("video") || MODE("attachment"))
        return choose_files(owner, 1, out, cap);
    const WCHAR *title = MODE("map") ? L"Latitude, longitude" :
        MODE("stateEditor") ? L"Edit state (JSON)" : L"Edit text";
#undef MODE
    if (vl > INT_MAX / 2) return -2;
    WCHAR *initial = calloc(vl * 2 + 1, sizeof(WCHAR));
    if (!initial) return -1;
    // Expand LF to CRLF in place for the multiline Win32 edit control.
    int len = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)value,
                                  (int)vl, initial + vl, (int)vl);
    if (vl && !len) { free(initial); return -1; }
    WCHAR *dst = initial;
    for (int i = 0; i < len; i++) {
        WCHAR c = initial[vl + i];
        if (c == L'\n' && (dst == initial || dst[-1] != L'\r')) *dst++ = L'\r';
        *dst++ = c;
    }
    *dst = 0;
    Editor editor = {title, initial, out, cap, -1};
    // Empty menu, default dialog class and empty title follow DLGTEMPLATE.
    struct { DLGTEMPLATE dialog; WORD extras[3]; } layout = {0};
    layout.dialog.style = WS_POPUP | WS_CAPTION | WS_SYSMENU | DS_MODALFRAME | DS_CENTER;
    layout.dialog.cx = 320;
    layout.dialog.cy = 202;
    DialogBoxIndirectParamW(GetModuleHandleW(NULL), &layout.dialog, owner, edit_proc, (LPARAM)&editor);
    free(initial);
    return editor.result;
}
