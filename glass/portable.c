// CPU version of mac/glass.metal.inc, shared by Linux and the browser.
// All positions and radii are in layout points. Only the final raster scales.
#include <stdint.h>
#ifndef __wasm__
#include <stdlib.h>
#endif

#ifdef __wasm__
enum { MAX_PIXELS = 1920000 };
#else
enum { MAX_PIXELS = 4194304 };
#endif
enum { MAX_PANES = 1024 };
typedef struct {
    uint8_t c[4];
} Pixel;
typedef struct {
    float x, y, w, h, r, alpha, left, top, right, bottom;
    int kind;
} Pane;
typedef struct {
    int w, h, count, previous, dirty, theme;
    float width, height;
    float left, top, right, bottom;
    Pane panes[MAX_PANES];
    Pixel paper[MAX_PIXELS], soft[MAX_PIXELS], out[MAX_PIXELS];
} Glass;

static float minf(float a, float b) { return a < b ? a : b; }
static float maxf(float a, float b) { return a > b ? a : b; }
static float sat(float a) { return minf(1, maxf(0, a)); }
static float mix(float a, float b, float f) { return a + (b - a) * f; }
static float smooth(float a, float b, float x) {
    float t = sat((x - a) / (b - a));
    return t * t * (3 - 2 * t);
}
static float length2(float x, float y) { return __builtin_sqrtf(x * x + y * y); }
static float absf(float a) { return __builtin_fabsf(a); }
// exp(-x), x >= 0. Range reduction keeps the inner loop independent of libm.
static float fall(float x) {
    if (x >= 12)
        return 0;
    float a = 1 - x * (1.f / 256);
    a *= a;
    a *= a;
    a *= a;
    a *= a;
    a *= a;
    a *= a;
    a *= a;
    return a * a;
}
typedef struct { float base[3], key[3], accent[3]; } Colors;
static const Colors daylight = {{.918, .914, .985}, {.49, .19, .92}, {.10, .81, .67}},
                    dark = {{.035, .029, .091}, {.535, .18, .995}, {.088, .962, .794}},
                    blood = {{.055, .006, .021}, {.65, .018, .15}, {.90, .09, .135}};
static const Colors *colors(Glass *g) {
    if (g->theme == 5) return &daylight;
    return g->theme == 2 || g->theme == 4 ? &blood : &dark;
}
static uint8_t byte(float x) { return (uint8_t)(255 * sat(x) + .5f); }

// Only the two wave centers need trigonometry, once per column.
#ifdef __wasm__
extern float sinf(float);
#else
#include <math.h>
#endif
static void wallpaper(Glass *g) {
    int w = g->w, h = g->h;
    const Colors *c = colors(g);
    for (int i = 0; i < w; i++) {
        float x = (i + .5f) / w, p = .42f + .275f * sinf(x * 5.85f + .92f);
        float m = .61f + .225f * sinf(x * 6.4f + 1.82079633f);
        float light = .25f + .75f * smooth(0, .95f, x);
        for (int j = 0; j < h; j++) {
            float y = (j + .5f) / h, u = y - p, v = y - m;
            float a = .28f * fall(3.5f * length2(x - .22f, y - .16f)) +
                      (.42f * fall(absf(u) * 6.5f) + .25f * fall(absf(u) * 65)) *
                          (1 - .87f * smooth(-.004f, .008f, u)) +
                      .11f * fall(absf(u + .04f) * 48);
            float b = (.21f * fall(absf(v) * 6) + .35f * fall(absf(v) * 65)) * light *
                          (.18f + .82f * smooth(-.004f, .005f, v)) +
                      .24f * fall(absf(v - .015f) * 370) + .095f * fall(absf(v - .025f) * 420) +
                      .10f * fall(4 * length2(x - .88f, y - .88f));
            float fade = 1 - .55f * smooth(.31f, .52f, absf(y - .5f));
            Pixel *dst = &g->paper[j * w + i];
            if (g->theme >= 3) {
                a = .46f * fall(5 * length2(x, y - .84f)) + .14f * fall(5 * length2(x - .43f, y - .22f));
                b = .62f * fall(7 * length2(x - .96f, y)) + .15f * fall(5 * length2(x - .9f, y - 1));
                if (g->theme == 5) {
                    for (int k = 0; k < 3; k++)
                        dst->c[k] = byte(mix(mix(c->base[k], c->key[k], .69f * a), c->accent[k], .56f * b));
                    dst->c[3] = 255;
                    continue;
                }
                if (g->theme == 4) b *= .45f;
                fade = .85f;
            }
            for (int k = 0; k < 3; k++)
                dst->c[k] = byte((c->base[k] + c->key[k] * a + c->accent[k] * b) * fade);
            dst->c[3] = 255;
        }
    }
}

// Separable running box filter. Two passes approximate the Metal blur.
static void blur(Pixel *src, Pixel *dst, int width, int height, int stride, int step, int r) {
    for (int j = 0; j < height; j++) {
        Pixel *s = src + j * step, *d = dst + j * step;
        int sum[3] = {0};
        for (int i = -r; i < width; i++) {
            int add = (i + r < width ? i + r : width - 1) * stride;
            int sub = (i > r ? i - r - 1 : 0) * stride;
            for (int k = 0; k < 3; k++) {
                sum[k] += s[add].c[k];
                if (i > r)
                    sum[k] -= s[sub].c[k];
                if (i >= 0)
                    d[i * stride].c[k] = sum[k] / (i < r ? i + r + 1 : 2 * r + 1);
            }
        }
    }
}
static void begin(Glass *g, float width, float height, int theme) {
    if (theme != g->theme) {
        g->theme = theme;
        g->w = 0; // Rebuild both wallpaper textures even at the same resolution.
    }
    g->left = width;
    g->top = height;
    g->right = g->bottom = 0;
    if (width != g->width || height != g->height)
        g->dirty = 2;
    g->width = width;
    g->height = height;
    g->count = 0;
}
// Repaint both footprints of a moving pane, including its shadow. Replaying
// intersecting panes in layout order keeps overlaps and removals correct.
static void damage(Glass *g, Pane p) {
    if (g->dirty == 2 || p.w <= 0)
        return;
    g->dirty = 1;
    g->left = minf(g->left, p.x - 31);
    g->right = maxf(g->right, p.x + p.w + 31);
    g->top = minf(g->top, p.y - 31);
    g->bottom = maxf(g->bottom, p.y + p.h + 31);
}
static void pane(Glass *g, float x, float y, float w, float h, float r, int kind, float cx, float cy,
                 float cw, float ch, float alpha) {
    if (g->count >= MAX_PANES || !(w > 0 && h > 0 && alpha > 0))
        return;
    Pane next = {x, y, w, h, r, alpha, cx, cy, cx + cw, cy + ch, kind};
    Pane *old = &g->panes[g->count++];
    if (g->count > g->previous || old->x != x || old->y != y || old->w != w || old->h != h ||
        old->r != r || old->kind != kind || old->alpha != alpha || old->left != cx || old->top != cy ||
        old->right != next.right || old->bottom != next.bottom) {
        if (g->count <= g->previous)
            damage(g, *old);
        damage(g, next);
    }
    *old = next;
}
#ifndef __wasm__
// Integrate the outer silhouette and the inner reflection separately. A
// single center sample can skip the glint on a rounded, one-pixel rim.
static void sample_rim(float qx, float qy, float radius, float sx, float sy,
                       float *coverage, float *line) {
    float area = 0, shine = 0;
    for (int j = -1; j <= 1; j += 2) {
        float y = qy + j * .25f * sy;
        for (int i = -1; i <= 1; i += 2) {
            float x = qx + i * .25f * sx;
            float d = length2(maxf(x, 0), maxf(y, 0)) + minf(maxf(x, y), 0) - radius;
            float weight = 1 - smooth(-.29f * sx, .29f * sx, d);
            area += weight;
            shine += weight * (1 - smooth(.48f, 1.32f, -d));
        }
    }
    *coverage = area * .25f;
    *line = area > 0 ? shine / area : 0;
}
#endif

static void shade(Glass *g, Pane l, int leftPx, int topPx, int rightPx, int bottomPx) {
    const Colors *c = colors(g);
    float sx = g->width / g->w, sy = g->height / g->h;
    int hover = l.kind == 8, primary = l.kind == 3 || hover;
    int panel = l.kind == 1 || l.kind == 0, on = l.kind == 5, lit = l.kind == 7;
    int pale = g->theme == 5, reflection = l.kind == 6 || lit;
    float hw = l.w * .5f, hh = l.h * .5f, r = maxf(.1f, minf(l.r, minf(hw, hh)));
    float span = minf(20, r * .91f), offset = panel ? 9 : 4;
    if (pale) offset = panel ? 5 : 2;
    float left = l.x - 30, top = l.y - 30, right = l.x + l.w + 30, bottom = l.y + l.h + 30;
    if (l.right > l.left) {
        left = maxf(left, l.left);
        top = maxf(top, l.top);
        right = minf(right, l.right);
        bottom = minf(bottom, l.bottom);
    }
    if (!(left < g->width && top < g->height && right > 0 && bottom > 0))
        return;
    int x0 = maxf(leftPx, left / sx + .5f), x1 = minf(rightPx, right / sx + .5f);
    int y0 = maxf(topPx, top / sy + .5f), y1 = minf(bottomPx, bottom / sy + .5f);
    if (x0 >= x1 || y0 >= y1)
        return;
#ifndef __wasm__
    // Native overlays have no foreground text in this pass. Blur the panes
    // already drawn beneath the panel, before its own shadow or rim.
    int cols = (x1 - x0 + 3) / 4, rows = (y1 - y0 + 3) / 4;
    Pixel *frost = l.kind == 0 ? malloc(2 * cols * rows * sizeof(Pixel)) : NULL;
    if (frost) {
        Pixel *tmp = frost + cols * rows;
        int radius = maxf(1, 3 / sx);
        for (int j = 0; j < rows; j++)
            for (int i = 0; i < cols; i++)
                frost[j * cols + i] = g->out[(y0 + 4 * j) * g->w + x0 + 4 * i];
        for (int pass = 0; pass < 2; pass++) {
            blur(frost, tmp, cols, rows, 1, cols, radius);
            blur(tmp, frost, rows, cols, cols, 1, radius);
        }
    }
#endif
    // Flush glass has no raised rim or cast shadow at the window edges.
    if (panel && l.r == 0 && l.x == 0 && l.w >= g->width) {
        int start = maxf(y0, l.y / sy + .5f), end = minf(y1, (l.y + l.h) / sy + .5f);
        for (int j = start; j < end; j++)
            for (int i = x0; i < x1; i++) {
                int n = j * g->w + i;
                Pixel base = g->soft[n];
#ifndef __wasm__
                if (frost) base = frost[(j-y0)/4 * cols + (i-x0)/4];
#endif
                for (int k = 0; k < 3; k++) {
                    float tint = pale ? 1 : mix(c->base[k], c->key[k], .06f);
                    float body = mix(base.c[k] / 255.f, tint, l.kind == 0 ? .28f : (pale ? .44f : .54f));
                    g->out[n].c[k] = byte(mix(g->out[n].c[k] / 255.f, body, l.alpha));
                }
            }
#ifndef __wasm__
        free(frost);
#endif
        return;
    }
    float tint[3];
    for (int k = 0; k < 3; k++)
        tint[k] = on        ? c->accent[k]
                  : primary ? c->key[k]
                            : mix(c->base[k], c->key[k], l.kind == 4 ? .075f : .12f);
    for (int j = y0; j < y1; j++) {
        float y = (j + .5f) * sy - l.y - hh, v = y / hh, qy = absf(y) - hh + r;
        for (int i = x0; i < x1; i++) {
            float x = (i + .5f) * sx - l.x - hw, u = x / hw, qx = absf(x) - hw + r;
            float ax = maxf(qx, 0), ay = maxf(qy, 0);
            float d = length2(ax, ay) + minf(maxf(qx, qy), 0) - r;
            Pixel *out = &g->out[j * g->w + i];
            if (reflection) {
                if (d > .6f * sx) continue;
            } else if (d > -.6f * sx || l.alpha < 1) {
                float q = absf(y - offset) - hh + r;
                float shadow = length2(ax, maxf(q, 0)) + minf(maxf(qx, q), 0) - r;
                float shade = l.alpha * fall(maxf(shadow, 0) / (panel ? 9 : 5));
                for (int k = 0; k < 3; k++)
                    out->c[k] *= 1 - (pale ? (k == 2 ? .021f : .056f) : .34f) * shade;
                if (d > .6f * sx)
                    continue;
            }
            float depth = maxf(0, -d), z = sat(depth / span), spec = 0, dx = 0, dy = 0;
            if (z < 1) {
                ax += .0001f;
                ay += .0001f;
                float norm = length2(ax, ay), nx = (x < 0 ? -ax : ax) / norm,
                      ny = (y < 0 ? -ay : ay) / norm;
                float slope = (1 - z) * .996f, cosI = __builtin_sqrtf(1 - slope * slope),
                      sinT = slope / 1.49f;
                float bend =
                    span * (2.45f + cosI) * (slope * __builtin_sqrtf(1 - sinT * sinT) - cosI * sinT);
                dx = nx * bend / sx;
                dy = ny * bend / sy;
                float s = nx * .60f + ny * .80f;
                s *= s;
                float s2 = s;
                s *= s;
                s *= s;
                s *= s;
                spec = s * s2;
            }
            float side = smooth(-.45f, .82f, .48f * u + .52f * v);
            float shoulder = .53f * u + .47f * v;
            shoulder *= shoulder;
            float key = sat(.08f + .72f * shoulder + .68f * spec), line = 1 - smooth(.48f, 1.32f, depth);
            float edge = (.08f + .18f * key) * fall(depth / 3.1f) +
                         (panel ? .17f : .08f) * shoulder * fall(depth / (panel ? 36 : 9));
            float coverage = 1 - smooth(-.58f * sx, .58f * sx, d);
#ifndef __wasm__
            if (sx > .6f && d > -1.32f - .5f * sx)
                sample_rim(qx, qy, r, sx, sy, &coverage, &line);
#endif
            float glaze = .94f * smooth(.09f, .88f, z), alpha = l.alpha * coverage;
            float inset = 1 - .13f * fall(absf(depth - 1.7f) * 2);
            float pearl = pale ? fall(depth / 2.8f) : 0;
            // Reflect across the existing glass without replacing its center.
            if (reflection) {
                float strength = lit ? .64f : .39f;
                float shine = strength * ((.49f + .38f * key) * line + (.14f + .15f * key) * fall(depth / 3.1f));
                for (int k = 0; k < 3; k++) {
                    float base = out->c[k] / 255.f;
                    float hue = mix(c->key[k], c->accent[k], side);
                    float body = lit ? mix(base, c->key[k], .055f) : base;
                    float glint = mix(hue, 1, pale ? .08f : .22f + .24f * spec);
                    out->c[k] = byte(mix(base, mix(body, glint, shine), alpha));
                }
                continue;
            }
            for (int k = 0; k < 3; k++) {
                float hue = mix(c->key[k], c->accent[k], side);
                float shift = 1 + (1 - k) * .035f;
                int a = minf(g->w - 1, maxf(0, i + .5f - dx * shift)),
                    b = minf(g->h - 1, maxf(0, j + .5f - dy * shift));
                int index = b * g->w + a;
                float under = mix(g->paper[index].c[k], g->soft[index].c[k], glaze) / 255;
#ifndef __wasm__
                if (frost)
                    under = mix(under, frost[(j-y0)/4 * cols + (i-x0)/4].c[k] / 255.f, glaze);
#endif
                if (pale) {
                    float body = mix(under, 1, panel ? .28f : .44f);
                    if (primary || on) body = mix(under, tint[k], .92f + .06f * v);
                    else {
                        body = mix(body, hue, (.08f + .22f * key) * pearl);
                    }
                    if (hover) body *= .80f;
                    body = mix(body, 1, sat(.48f * edge + (.55f + .32f * key) * line));
                    out->c[k] = byte(mix(out->c[k] / 255.f, body, alpha));
                    continue;
                }
                float rim = panel ? hue : mix(mix(tint[k], 1, .55f), hue, primary || on ? 0 : .52f);
                float body = mix(under, tint[k],
                                 on                   ? .82f
                                 : primary            ? .70f
                                 : l.kind == 4        ? .49f
                                                      : .42f);
                body = (body + rim * edge + (k == 2 ? .024f : .021f) * (1 - v)) * inset;
                if (hover) body = mix(body, 1, .16f);
                body = mix(body, mix(rim, 1, .38f + .45f * spec), (.28f + .65f * key) * line);
                out->c[k] = byte(mix(out->c[k] / 255.f, body, alpha));
            }
        }
    }
#ifndef __wasm__
    free(frost);
#endif
}
#ifdef __wasm__
// ui.web has no colored triangle plane. Blend the shared radial fields in
// linear light over the glass texture, beneath the browser's labels.
extern float powf(float, float);
typedef struct { float x, y, rx, ry, rgb[3], alpha; } Halo;
static Halo halos[MAX_PANES];
static int halo_count, old_count;
static float linear[256];
static uint8_t srgb[4096];
static void damage_halo(Glass *g, Halo a) {
    damage(g, (Pane){.x=a.x-a.rx, .y=a.y-a.ry, .w=2*a.rx, .h=2*a.ry});
}
static void blend_halo(Glass *g, Halo a, int x0, int y0, int x1, int y1) {
    if (!srgb[4095]) {
        for (int i=0; i<256; i++) {
            float v=i/255.f;
            linear[i]=v<=.04045f ? v/12.92f : powf((v+.055f)/1.055f,2.4f);
        }
        for (int i=0; i<4096; i++) {
            float v=i/4095.f;
            srgb[i]=byte(v<=.0031308f ? v*12.92f : 1.055f*powf(v,1/2.4f)-.055f);
        }
    }
    float sx=g->w/g->width, sy=g->h/g->height;
    x0=maxf(x0,(a.x-a.rx)*sx);
    y0=maxf(y0,(a.y-a.ry)*sy);
    x1=minf(x1,(a.x+a.rx)*sx+1);
    y1=minf(y1,(a.y+a.ry)*sy+1);
    for (int j=y0; j<y1; j++) {
        float y=(j+.5f-a.y*sy)/(a.ry*sy);
        for (int i=x0; i<x1; i++) {
            float x=(i+.5f-a.x*sx)/(a.rx*sx);
            float alpha=a.alpha*(1-length2(x,y));
            if (alpha<=0) continue;
            Pixel *p=&g->out[j*g->w+i];
            for (int k=0; k<3; k++) {
                float v=mix(linear[p->c[k]],a.rgb[k],alpha);
                p->c[k]=srgb[(int)(4095*sat(v)+.5f)];
            }
        }
    }
}
#endif
static Pixel *render(Glass *g, int w, int h) {
    if (w < 1 || h < 1 || w > MAX_PIXELS / h || !(g->width > 0 && g->height > 0))
        return 0;
    if (g->w != w || g->h != h) {
        g->w = w;
        g->h = h;
        g->dirty = 2;
        wallpaper(g);
        int r = maxf(1, 12 * w / g->width);
        blur(g->paper, g->out, w, h, 1, w, r);
        blur(g->out, g->soft, h, w, w, 1, r);
        blur(g->soft, g->out, w, h, 1, w, r);
        blur(g->out, g->soft, h, w, w, 1, r);
    }
    for (int i = g->count; i < g->previous; i++)
        damage(g, g->panes[i]);
    g->previous = g->count;
    if (!g->dirty)
        return 0;
    // A change below frost also changes neighboring blurred samples.
    for (int i = 0; i < g->count; i++)
        if (g->panes[i].kind == 0) damage(g, g->panes[i]);
    int x0 = 0, y0 = 0, x1 = w, y1 = h;
    if (g->dirty == 1) {
        x0 = maxf(0, g->left * w / g->width);
        x1 = minf(w, g->right * w / g->width + 1);
        y0 = maxf(0, g->top * h / g->height);
        y1 = minf(h, g->bottom * h / g->height + 1);
    }
    g->dirty = 0;
    if (x0 >= x1 || y0 >= y1) return 0;
    for (int j = y0; j < y1; j++)
        __builtin_memcpy(g->out + j * w + x0, g->paper + j * w + x0, (x1 - x0) * sizeof(Pixel));
    for (int i = 0; i < g->count; i++)
        shade(g, g->panes[i], x0, y0, x1, y1);
#ifdef __wasm__
    for (int i=0; i<halo_count; i++)
        blend_halo(g,halos[i],x0,y0,x1,y1);
#endif
    return g->out;
}

#ifdef __wasm__
static Glass context;
void start(float w, float h, int theme) {
    begin(&context, w, h, theme);
    halo_count=0;
}
void halo(float x,float y,float rx,float ry,float r,float g,float b,float alpha) {
    if (halo_count>=MAX_PANES || !(rx>0 && ry>0 && alpha>0)) return;
    Halo next={x,y,rx,ry,{r,g,b},alpha};
    Halo *old=&halos[halo_count++];
    if (halo_count>old_count || old->x!=x || old->y!=y || old->rx!=rx || old->ry!=ry ||
        old->rgb[0]!=r || old->rgb[1]!=g || old->rgb[2]!=b || old->alpha!=alpha) {
        if (halo_count<=old_count) damage_halo(&context,*old);
        damage_halo(&context,next);
        *old=next;
    }
}
void place(float x, float y, float w, float h, float r, int kind, float cx, float cy, float cw, float ch,
           float opacity) {
    pane(&context, x, y, w, h, r, kind, cx, cy, cw, ch, opacity);
}
Pixel *paint(int w, int h) {
    for (int i=halo_count; i<old_count; i++) damage_halo(&context,halos[i]);
    old_count=halo_count;
    return render(&context, w, h);
}
#else
uint64_t adria_optics_open(void) { return (uintptr_t)calloc(1, sizeof(Glass)); }
void adria_optics_close(uint64_t h) { free((void *)(uintptr_t)h); }
uint64_t adria_optics_render(uint64_t handle, uint64_t w, uint64_t h, uint64_t moving) {
    return render((Glass *)(uintptr_t)handle, w, h) != 0;
}
void adria_optics_begin(uint64_t h, float w, float height, float phase, uint64_t theme, uint64_t blur,
                        uint64_t flat, uint64_t lines) {
    begin((Glass *)(uintptr_t)h, w, height, (int)theme);
}
void adria_optics_pane(uint64_t handle, float x, float y, float w, float h, float r, uint64_t kind,
                       float cx, float cy, float cw, float ch, float opacity) {
    pane((Glass *)(uintptr_t)handle, x, y, w, h, r, kind, cx, cy, cw, ch, opacity);
}
uint64_t adria_optics_pixels(uint64_t handle, uint64_t w, uint64_t h, uint64_t bgra, uint8_t *dst,
                             uint64_t cap) {
    if (!handle || !w || !h || w > MAX_PIXELS / h || cap < w * h * 4)
        return 0;
    Glass *g = (Glass *)(uintptr_t)handle;
    Pixel *src = g->out;
    if (g->w != (int)w || g->h != (int)h)
        return 0;
    if (!bgra)
        __builtin_memcpy(dst, src, w * h * 4);
    else
        for (uint64_t i = 0; i < w * h; i++)
            ((Pixel *)dst)[i] = (Pixel){{src[i].c[2], src[i].c[1], src[i].c[0], 255}};
    return 1;
}
#endif
