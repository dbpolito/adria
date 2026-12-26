#include <gtk/gtk.h>
#include <stdint.h>
#include <string.h>
#include <unistd.h>

// Window decorations belong to the compositor. Blood handles wheel zoom and
// drag resizing but doesn't expose pinch events or a diagonal cursor.
float adria_titlebar_left(void) { return 0; }
float adria_titlebar_height(void) { return 52; }
float adria_pinch(void) { return 1; }
void adria_resize_cursor(int32_t enabled) { (void)enabled; }

int32_t adria_open_gallery(void) {
    g_autofree char *exe = g_file_read_link("/proc/self/exe", NULL);
    if (!exe) return 0;
    g_autofree char *root = g_path_get_dirname(exe);
    const char *files[] = {"adria-ps", "examples/showcase.js",
                           "examples/showcase.state.json", "examples/report.js"};
    for (size_t i = 0; i < G_N_ELEMENTS(files); i++) {
        g_autofree char *path = g_build_filename(root, files[i], NULL);
        if (access(path, i == 0 ? X_OK : R_OK)) return 0;
    }
    char *args[] = {exe, "--gallery", NULL};
    return g_spawn_async(root, args, NULL, G_SPAWN_DEFAULT, NULL, NULL, NULL, NULL);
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
        g_str_equal(mode, "dateRange") ? "Date range (YYYY-MM-DD/YYYY-MM-DD)" :
        g_str_equal(mode, "monthPicker") ? "Month (YYYY-MM)" :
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
