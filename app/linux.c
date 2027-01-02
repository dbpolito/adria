#include <gtk/gtk.h>
#include <stdint.h>
#include <string.h>
#include <unistd.h>
#include <dlfcn.h>
#include <glib/gstdio.h>

// Wayland associates the Adria window with adria.desktop by its app ID.
void adria_set_icon(void) { gtk_window_set_default_icon_name("adria"); }

// AppIndicator exports a native StatusNotifierItem and its menu to the
// desktop bar. Resolve it only for --tray so normal launches stay unchanged.
static int tray_event;
static char *tray_dir, *tray_png;
static void tray_cleanup(void) {
    if (tray_png) g_remove(tray_png);
    if (tray_dir) g_rmdir(tray_dir);
}
static void tray_activate(GtkMenuItem *item, gpointer action) {
    tray_event = GPOINTER_TO_INT(action);
}

int32_t adria_tray_open(const uint8_t *mark, size_t len) {
    if (!gtk_init_check(NULL, NULL)) return 0;
    g_autoptr(GDBusConnection) bus = g_bus_get_sync(G_BUS_TYPE_SESSION, NULL, NULL);
    if (!bus) return 0;
    g_autoptr(GVariant) reply = g_dbus_connection_call_sync(bus, "org.freedesktop.DBus",
        "/org/freedesktop/DBus", "org.freedesktop.DBus", "NameHasOwner",
        g_variant_new("(s)", "org.kde.StatusNotifierWatcher"), G_VARIANT_TYPE("(b)"),
        G_DBUS_CALL_FLAGS_NONE, 2000, NULL, NULL);
    gboolean available = FALSE;
    if (reply) g_variant_get(reply, "(b)", &available);
    if (!available) return 0;
    void *lib = dlopen("libayatana-appindicator3.so.1", RTLD_NOW | RTLD_LOCAL);
    if (!lib) lib = dlopen("libappindicator3.so.1", RTLD_NOW | RTLD_LOCAL);
    if (!lib) return 0;
    void *(*create)(const char *, const char *, int, const char *) = dlsym(lib, "app_indicator_new_with_path");
    void (*set_menu)(void *, GtkMenu *) = dlsym(lib, "app_indicator_set_menu");
    void (*status)(void *, int) = dlsym(lib, "app_indicator_set_status");
    if (!create || !set_menu || !status) return 0;
    tray_dir = g_dir_make_tmp("adria-tray-XXXXXX", NULL);
    if (!tray_dir) return 0;
    atexit(tray_cleanup);
    tray_png = g_build_filename(tray_dir, "adria-mark.png", NULL);
    if (!g_file_set_contents(tray_png, (const char *)mark, len, NULL)) return 0;
    void *indicator = create("adria", "adria-mark", 0, tray_dir);
    if (!indicator) return 0;
    GtkWidget *menu = gtk_menu_new();
    GtkWidget *toggle = NULL;
    for (int i = 1; i <= 2; ++i) {
        GtkWidget *item = gtk_menu_item_new_with_label(i == 1 ? "Show / hide Adria" : "Quit Adria");
        if (i == 1) toggle = item;
        g_signal_connect(item, "activate", G_CALLBACK(tray_activate), GINT_TO_POINTER(i));
        gtk_menu_shell_append(GTK_MENU_SHELL(menu), item);
    }
    gtk_widget_show_all(menu);
    set_menu(indicator, GTK_MENU(menu));
    void (*secondary)(void *, GtkWidget *) = dlsym(lib, "app_indicator_set_secondary_activate_target");
    if (secondary) secondary(indicator, toggle);
    status(indicator, 1);
    return 1;
}

int32_t adria_tray_poll(void) {
    for (int i = 0; i < 16 && g_main_context_iteration(NULL, FALSE); ++i) {}
    int event = tray_event;
    tray_event = 0;
    return event;
}

void adria_notify(const uint8_t *text, size_t len) {
    GDBusConnection *bus = g_bus_get_sync(G_BUS_TYPE_SESSION, NULL, NULL);
    if (!bus) return;
    char *body = g_markup_escape_text((const char *)text, len);
    g_dbus_connection_call(bus, "org.freedesktop.Notifications",
        "/org/freedesktop/Notifications", "org.freedesktop.Notifications", "Notify",
        g_variant_new("(susssasa{sv}i)", "Adria", 0u, "adria", "Adria", body, NULL, NULL, -1),
        NULL, G_DBUS_CALL_FLAGS_NONE, 3000, NULL, NULL, NULL);
    g_free(body);
    g_object_unref(bus);
}

// Resolve libsecret only for users who enable the system store. Keep the
// library loaded because it registers GObject types for the process lifetime.
int32_t adria_vault(int32_t op, const uint8_t *key, size_t n, const uint8_t *value, size_t len,
                    uint8_t *out, size_t cap) {
    static gsize init;
    static void *lib;
    if (g_once_init_enter(&init)) {
        lib = dlopen("libsecret-1.so.0", RTLD_NOW | RTLD_LOCAL);
        g_once_init_leave(&init, 1);
    }
    if (!lib || n != 64 || len > cap) return -1;
    void *(*schema_new)(const char *, int, ...) = dlsym(lib, "secret_schema_new");
    void (*unref)(void *) = dlsym(lib, "secret_schema_unref");
    char *(*lookup)(const void *, void *, GError **, ...) = dlsym(lib, "secret_password_lookup_sync");
    gboolean (*store)(const void *, const char *, const char *, const char *, void *, GError **, ...) =
        dlsym(lib, "secret_password_store_sync");
    gboolean (*clear)(const void *, void *, GError **, ...) = dlsym(lib, "secret_password_clear_sync");
    void (*release)(char *) = dlsym(lib, "secret_password_free");
    if (!schema_new || !unref || !lookup || !store || !clear || !release) return -1;
    void *schema = schema_new("org.adria.mcp", 0, "account", 0, NULL);
    if (!schema) return -1;
    g_autofree char *account = g_strndup((const char *)key, n);
    GError *error = NULL;
    int32_t result = 0;
    if (op == 0) {
        char *secret = lookup(schema, NULL, &error, "account", account, NULL);
        if (secret) {
            size_t size = strlen(secret);
            if (size <= cap) { memcpy(out, secret, size); result = (int32_t)size; }
            else result = -1;
            release(secret);
        }
    } else if (op == 1) {
        g_autofree char *text = g_strndup((const char *)value, len);
        if (!store(schema, "default", "Adria MCP", text, NULL, &error, "account", account, NULL)) result = -1;
    } else {
        clear(schema, NULL, &error, "account", account, NULL);
    }
    unref(schema);
    if (error) { g_error_free(error); return -1; }
    return result;
}

// Window decorations belong to the compositor. Blood handles wheel zoom and
// drag resizing but doesn't expose pinch events or a diagonal cursor.
float adria_titlebar_left(void) { return 0; }
float adria_titlebar_height(void) { return 52; }
float adria_pinch(void) { return 1; }
void adria_resize_cursor(int32_t enabled) { (void)enabled; }

int32_t adria_executable(uint8_t *out, size_t cap) {
    g_autofree char *exe = g_file_read_link("/proc/self/exe", NULL);
    if (!exe) return 0;
    size_t n = strlen(exe);
    if (n > cap) return 0;
    memcpy(out, exe, n);
    return (int32_t)n;
}

static char *choose_files(const char *mode) {
    int limit = g_str_equal(mode, "gallery") ? 9 : g_str_equal(mode, "compare") ? 2 : 1;
    GtkWidget *dialog = gtk_file_chooser_dialog_new(
        "Add filenames to canvas and future OpenCode requests", NULL,
        GTK_FILE_CHOOSER_ACTION_OPEN, "Cancel", GTK_RESPONSE_CANCEL,
        "Use names", GTK_RESPONSE_ACCEPT, NULL);
    GtkFileChooser *picker = GTK_FILE_CHOOSER(dialog);
    gtk_file_chooser_set_select_multiple(picker, limit > 1);
    GString *names = g_string_new(NULL);
    if (gtk_dialog_run(GTK_DIALOG(dialog)) == GTK_RESPONSE_ACCEPT) {
        GSList *files = gtk_file_chooser_get_filenames(picker);
        for (GSList *p = files; p && limit--; p = p->next) {
            g_autofree char *name = g_filename_display_basename(p->data);
            if (names->len) g_string_append(names, ", ");
            g_string_append(names, name);
        }
        g_slist_free_full(files, g_free);
    }
    gtk_widget_destroy(dialog);
    return g_string_free(names, names->len == 0);
}

static char *edit_text(const char *mode, const char *value, size_t len) {
    const char *title = g_str_equal(mode, "map") ? "Latitude, longitude" :
        g_str_equal(mode, "stateEditor") ? "Edit state (JSON)" : "Edit text";
    GtkWidget *dialog = gtk_dialog_new_with_buttons(title, NULL, GTK_DIALOG_MODAL,
        "Cancel", GTK_RESPONSE_CANCEL, "Apply", GTK_RESPONSE_ACCEPT, NULL);
    GtkWidget *box = gtk_dialog_get_content_area(GTK_DIALOG(dialog));
    gtk_container_add(GTK_CONTAINER(box), gtk_label_new(
        "Applied text is included in future OpenCode requests."));
    GtkWidget *scroll = gtk_scrolled_window_new(NULL, NULL);
    gtk_widget_set_size_request(scroll, 540, 320);
    GtkWidget *editor = gtk_text_view_new();
    gtk_text_view_set_monospace(GTK_TEXT_VIEW(editor), TRUE);
    GtkTextBuffer *buffer = gtk_text_view_get_buffer(GTK_TEXT_VIEW(editor));
    gtk_text_buffer_set_text(buffer, value ? value : "", len);
    gtk_container_add(GTK_CONTAINER(scroll), editor);
    gtk_container_add(GTK_CONTAINER(box), scroll);
    gtk_widget_show_all(dialog);
    gtk_widget_grab_focus(editor);
    char *result = NULL;
    if (gtk_dialog_run(GTK_DIALOG(dialog)) == GTK_RESPONSE_ACCEPT) {
        GtkTextIter start, end;
        gtk_text_buffer_get_bounds(buffer, &start, &end);
        result = gtk_text_buffer_get_text(buffer, &start, &end, FALSE);
    }
    gtk_widget_destroy(dialog);
    return result;
}

int32_t adria_document(const uint8_t *kind, size_t kl, const uint8_t *value, size_t vl,
                       uint8_t *out, size_t cap) {
    if (!gtk_init_check(NULL, NULL)) return -1;
    g_autofree char *mode = g_strndup((const char *)kind, kl);
    const char *media[] = {"image", "gallery", "compare", "pdf", "audio", "video", "attachment", NULL};
    g_autofree char *result = g_strv_contains(media, mode)
        ? choose_files(mode) : edit_text(mode, (const char *)value, vl);
    while (gtk_events_pending()) gtk_main_iteration_do(FALSE);
    if (!result) return -1;
    size_t size = strlen(result);
    if (size > cap) return -2;
    memcpy(out, result, size);
    return size;
}
