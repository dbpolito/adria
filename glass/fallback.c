// Only Metal supplies an external texture. Keep the same ABI for
// desktop linkers that retain unreachable FFI calls.
#include <stdint.h>
// Blood 0.0.26 supplies this optional Window.bind_external entry point
// only in its macOS backend. Never accept a native texture on other hosts.
uint64_t blood_mac_set_external_texture(uint64_t host,uint64_t slot,uint64_t kind,uint64_t object,uint64_t flags) { return 0; }
#ifndef __linux__
uint64_t adria_optics_render(uint64_t handle,uint64_t w,uint64_t h,uint64_t moving) { return 0; }
uint64_t adria_optics_open(void) { return 0; }
void adria_optics_close(uint64_t handle) {}
void adria_optics_begin(uint64_t handle,float w,float h,float phase,uint64_t theme,uint64_t blur,uint64_t flat,uint64_t lines) {}
void adria_optics_pane(uint64_t handle,float x,float y,float w,float h,float r,uint64_t kind,float cx,float cy,float cw,float ch,float opacity) {}
uint64_t adria_optics_pixels(uint64_t handle,uint64_t w,uint64_t h,uint64_t bgra,uint8_t *dst,uint64_t cap) { return 0; }
#endif
