// Software preview of Blood UI frame buffers on hosts without Metal.
// Wire layout: pkg/ui 0.0.27, also described by docs/assets/live/abi.js.
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

int32_t adria_web_asset(const uint8_t *path,size_t len,uint8_t *out,size_t cap) {
#if __has_include("../.adria-build/web.h")
#include "../.adria-build/web.h"
#endif
    return 0;
}
#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#elif defined(__linux__)
#include <cairo/cairo.h>
#endif

typedef struct { float x,y,w,h; } Box;
typedef struct { Box box; float radii[4]; } Clip;
typedef struct {
    Box box,clip;
    uint32_t kind,flags;
    uint16_t radius[4],border[4],fill[4],second[4],shadow[4];
} Quad;
typedef struct {
    Box box,clip;
    uint32_t start,len;
    uint16_t size;
    uint8_t face,align,rgba[4];
    float dx,dy,loose,fade;
} Run;
typedef struct {
    float x,y,cx,cy,endX,endY,halfWidth,length;
    uint16_t arc[4],ink[4];
    uint32_t clip,duty,caps,kind;
} Stroke;
typedef struct { float xy[6]; uint16_t color[3][4]; uint32_t clip,flags,reserved[2]; } Triangle;
_Static_assert(sizeof(Triangle)==64,"UI triangle ABI");
_Static_assert(sizeof(Quad)==80 && sizeof(Run)==64 && sizeof(Stroke)==64,"UI frame ABI");

static double half_value(uint16_t bits) {
    int exp=(bits>>10)&31;
    if ((bits&0x8000) || exp==31) return 0;
    return ldexp((bits&1023)+(exp?1024:0),exp?exp-25:-24);
}

static double channel(uint16_t value, double alpha) {
    double c=fmin(1,half_value(value)/alpha);
    return c<=0.0031308 ? c*12.92 : 1.055*pow(c,1.0/2.4)-0.055;
}

#ifdef __linux__
// Match the GPU's barycentric, premultiplied interpolation. Use a half-open
// edge rule so adjacent triangles never brighten a shared diagonal twice.
static void triangle(uint8_t *out,int w,int h,const Triangle *t,const Clip *clips,size_t nc) {
    const float *p=t->xy;
    double l=0,r=w,top=0,bottom=h;
    if(t->clip<nc){
        Box b=clips[t->clip].box;
        l=fmax(l,b.x); r=fmin(r,b.x+b.w);
        top=fmax(top,b.y); bottom=fmin(bottom,b.y+b.h);
    }
    l=fmax(l,fmin(p[0],fmin(p[2],p[4])));
    r=fmin(r,fmax(p[0],fmax(p[2],p[4])));
    top=fmax(top,fmin(p[1],fmin(p[3],p[5])));
    bottom=fmin(bottom,fmax(p[1],fmax(p[3],p[5])));
    if(l>=r || top>=bottom) return;
    double dx=p[2]-p[0],dy=p[3]-p[1],ex=p[4]-p[0],ey=p[5]-p[1];
    double det=dx*ey-dy*ex;
    if(!isfinite(det) || fabs(det)<1e-6) return;
    double ink[3][4];
    for(int i=0;i<3;i++) for(int j=0;j<4;j++) ink[i][j]=half_value(t->color[i][j]);
    for(int y=(int)ceil(top-0.5);y+0.5<bottom;y++) for(int x=(int)ceil(l-0.5);x+0.5<r;x++){
        double X=x+0.500001-p[0],Y=y+0.500002-p[1];
        double b=(X*ey-Y*ex)/det,c=(Y*dx-X*dy)/det,a=1-b-c;
        if(a<0 || b<0 || c<0) continue;
        double alpha=a*ink[0][3]+b*ink[1][3]+c*ink[2][3];
        if(alpha<=0) continue;
        uint8_t *dest=out+4*(y*w+x);
        for(int j=0;j<3;j++){
            double linear=(a*ink[0][j]+b*ink[1][j]+c*ink[2][j])/alpha;
            double srgb=linear<=0.0031308?12.92*linear:1.055*pow(linear,1/2.4)-0.055;
            dest[2-j]=(uint8_t)fmin(255,0.5+255*srgb*alpha+dest[2-j]*(1-alpha));
        }
    }
}

static void clip_box(cairo_t *ctx, Box b) {
    if (b.w>0 && b.h>0) {
        cairo_rectangle(ctx,b.x,b.y,b.w,b.h);
        cairo_clip(ctx);
    }
}
static void rounded_box(cairo_t *ctx,Box b,const Quad *q,double inset) {
    const double pi=3.14159265359;
    double x=b.x+inset,y=b.y+inset,w=b.w-2*inset,h=b.h-2*inset;
    if (w<=0 || h<=0) return;
    double radius[4];
    for (int j=0;j<4;j++) radius[j]=fmin(fmax(0,half_value(q->radius[j])-inset),fmin(w,h)*0.5);
    cairo_new_sub_path(ctx);
    cairo_arc(ctx,x+w-radius[1],y+radius[1],radius[1],-pi/2,0);
    cairo_arc(ctx,x+w-radius[2],y+h-radius[2],radius[2],0,pi/2);
    cairo_arc(ctx,x+radius[3],y+h-radius[3],radius[3],pi/2,pi);
    cairo_arc(ctx,x+radius[0],y+radius[0],radius[0],pi,1.5*pi);
    cairo_close_path(ctx);
}
#endif

int32_t adria_paint(int32_t w,int32_t h,const Quad *quads,size_t nq,const Run *runs,size_t nr,
                    const uint8_t *text,size_t nt,const Clip *clips,size_t nc,
                    const Stroke *strokes,size_t ns,const Triangle *tris,size_t ntri,uint8_t *out,size_t cap) {
#if defined(__linux__) || defined(_WIN32)
    if (w<1 || h<1 || w>1600 || h>1200 || cap!=(size_t)w*h*4 || !nq) return 0;
#ifdef __linux__
    cairo_surface_t *surface=cairo_image_surface_create_for_data(out,CAIRO_FORMAT_ARGB32,w,h,4*w);
    cairo_t *ctx=cairo_create(surface);
#else
    BITMAPINFO info={0};
    info.bmiHeader.biSize=sizeof(BITMAPINFOHEADER);
    info.bmiHeader.biWidth=w; info.bmiHeader.biHeight=-h;
    info.bmiHeader.biPlanes=1; info.bmiHeader.biBitCount=32;
    void *pixels=NULL;
    HDC dc=CreateCompatibleDC(NULL);
    HBITMAP bitmap=CreateDIBSection(dc,&info,DIB_RGB_COLORS,&pixels,NULL,0);
    if (!dc || !bitmap) { DeleteDC(dc); DeleteObject(bitmap); return 0; }
    HGDIOBJ old=SelectObject(dc,bitmap);
    SetBkMode(dc,TRANSPARENT);
    SelectObject(dc,GetStockObject(NULL_PEN));
#endif
    // Blood draws the quads in each band before its triangle layer.
#ifdef __linux__
    size_t cursor=0;
#endif
    for (size_t i=0;i<=nq;i++) {
#ifdef __linux__
        unsigned band=i<nq?((quads[i].flags>>8)&255):256;
        if(cursor<ntri && ((tris[cursor].flags>>8)&255)<band){
            cairo_surface_flush(surface);
            while(cursor<ntri && ((tris[cursor].flags>>8)&255)<band)
                triangle(out,w,h,&tris[cursor++],clips,nc);
            cairo_surface_mark_dirty(surface);
        }
#endif
        if(i==nq) break;
        const Quad *q=&quads[i];
        Box b=q->box, clip=q->clip;
        if (q->flags&32) {
            size_t index=q->flags>>16;
            if (index>=nc) continue;
            clip=clips[index].box;
        }
        double a=half_value(q->fill[3]);
        int glass=q->kind==2 || q->kind==3;
        double bw=q->kind==0 || glass?half_value(q->border[0]):0;
        double ba=bw>0?half_value(q->second[3]):0;
        if (b.w<=0 || b.h<=0 || (a<=0 && ba<=0 && q->kind!=5) || q->kind==4) continue;
#ifdef __linux__
        cairo_save(ctx);
        clip_box(ctx,clip);
        if (q->kind==5) {
            int vertical=half_value(q->shadow[0])>0.5;
            cairo_pattern_t *g=cairo_pattern_create_linear(b.x,b.y,b.x+(vertical?0:b.w),b.y+(vertical?b.h:0));
            for (int stop=0;stop<2;stop++) {
                const uint16_t *color=stop?q->second:q->fill;
                double alpha=half_value(color[3]), divisor=alpha>0?alpha:1;
                cairo_pattern_add_color_stop_rgba(g,stop,channel(color[0],divisor),channel(color[1],divisor),channel(color[2],divisor),alpha);
            }
            cairo_set_source(ctx,g);
            rounded_box(ctx,b,q,0);
            cairo_fill(ctx);
            cairo_pattern_destroy(g);
        } else if (a>0) {
            cairo_set_source_rgba(ctx,channel(q->fill[0],a),channel(q->fill[1],a),channel(q->fill[2],a),a);
            rounded_box(ctx,b,q,0);
            cairo_fill(ctx);
        }
        if (glass && a>0) {
            // Approximate the native glass shader's short top-edge wash.
            double wash=fmin(0.24,half_value(q->shadow[2])*5);
            cairo_pattern_t *shine=cairo_pattern_create_linear(b.x,b.y,b.x,b.y+fmin(16,b.h));
            cairo_pattern_add_color_stop_rgba(shine,0,1,1,1,wash);
            cairo_pattern_add_color_stop_rgba(shine,1,1,1,1,0);
            cairo_set_source(ctx,shine);
            rounded_box(ctx,b,q,0);
            cairo_fill(ctx);
            cairo_pattern_destroy(shine);
        }
        // Blood stores the inner border in second_ink, including on
        // transparent quads such as outline buttons.
        if (ba>0) {
            cairo_set_source_rgba(ctx,channel(q->second[0],ba),channel(q->second[1],ba),channel(q->second[2],ba),ba);
            rounded_box(ctx,b,q,0);
            rounded_box(ctx,b,q,bw);
            cairo_set_fill_rule(ctx,CAIRO_FILL_RULE_EVEN_ODD);
            cairo_fill(ctx);
        }
        cairo_restore(ctx);
#else
        if (a<0.08 && ba<0.08) continue;
        double rad=fmin(half_value(q->radius[0]),fmin(b.w,b.h)*0.5);
        SaveDC(dc);
        if (clip.w>0 && clip.h>0) IntersectClipRect(dc,clip.x,clip.y,clip.x+clip.w,clip.y+clip.h);
        HBRUSH brush=a>=0.08?CreateSolidBrush(RGB(channel(q->fill[0],a)*255,channel(q->fill[1],a)*255,channel(q->fill[2],a)*255)):NULL;
        HPEN pen=ba>=0.08?CreatePen(PS_SOLID,(int)ceil(bw),RGB(channel(q->second[0],ba)*255,channel(q->second[1],ba)*255,channel(q->second[2],ba)*255)):NULL;
        SelectObject(dc,brush?(HGDIOBJ)brush:GetStockObject(NULL_BRUSH));
        if (pen) SelectObject(dc,pen);
        RoundRect(dc,b.x,b.y,b.x+b.w,b.y+b.h,rad*2,rad*2);
        RestoreDC(dc,-1);
        if (brush) DeleteObject(brush);
        if (pen) DeleteObject(pen);
#endif
    }
    for (size_t i=0;i<ns;i++) {
        const Stroke *s=&strokes[i];
        double a=half_value(s->ink[3]);
        if (a<=0 || s->halfWidth<=0) continue;
        double r=channel(s->ink[0],a),g=channel(s->ink[1],a),b=channel(s->ink[2],a);
#ifdef __linux__
        cairo_save(ctx);
        if (s->clip<nc) clip_box(ctx,clips[s->clip].box);
        cairo_set_source_rgba(ctx,r,g,b,a);
        cairo_set_line_width(ctx,s->halfWidth*2);
        if (s->caps&1) cairo_set_line_cap(ctx,CAIRO_LINE_CAP_ROUND);
        if (s->kind==2) {
            if (s->endX>=0) cairo_arc(ctx,s->x,s->y,s->endX,s->cx,s->cy);
        } else {
            cairo_move_to(ctx,s->x,s->y);
            if (s->kind==1) cairo_curve_to(ctx,(s->x+2*s->cx)/3,(s->y+2*s->cy)/3,
                (s->endX+2*s->cx)/3,(s->endY+2*s->cy)/3,s->endX,s->endY);
            else cairo_line_to(ctx,s->endX,s->endY);
        }
        cairo_stroke(ctx);
        cairo_restore(ctx);
#else
        HPEN pen=CreatePen(PS_SOLID,(int)ceil(s->halfWidth*2),RGB(r*255,g*255,b*255));
        HGDIOBJ before=SelectObject(dc,pen);
        if (s->kind==2) AngleArc(dc,s->x,s->y,s->endX,-s->cx*57.29578,(s->cx-s->cy)*57.29578);
        else { MoveToEx(dc,s->x,s->y,NULL); LineTo(dc,s->endX,s->endY); }
        SelectObject(dc,before); DeleteObject(pen);
#endif
    }
    for (size_t i=0;i<nr;i++) {
        const Run *run=&runs[i];
        if (!run->size || !run->len || run->start>nt || run->len>nt-run->start || run->len>1048576) continue;
        Box b=run->box,clip=run->clip;
        double size=run->size/64.0;
        if (run->align&64) {
            uint32_t slot;
            memcpy(&slot,&clip.x,4);
            if ((run->align&8) && clip.w>0) size*=clip.w;
            clip=slot<nc?clips[slot].box:(Box){0};
        }
        b.x+=run->dx; b.y+=run->dy;
        int align=run->align&3;
        const uint8_t *c=run->rgba;
        const char *src=(const char *)text+run->start;
#ifdef __linux__
        char *label=malloc(run->len+1);
        if (!label) continue;
        memcpy(label,src,run->len); label[run->len]=0;
        cairo_save(ctx);
        clip_box(ctx,clip);
        cairo_select_font_face(ctx,run->face==4?"monospace":"sans",CAIRO_FONT_SLANT_NORMAL,
            run->face==2 || run->face==3?CAIRO_FONT_WEIGHT_BOLD:CAIRO_FONT_WEIGHT_NORMAL);
        cairo_set_font_size(ctx,size);
        cairo_set_source_rgba(ctx,c[0]/255.,c[1]/255.,c[2]/255.,c[3]/255.);
        cairo_text_extents_t ext;
        cairo_text_extents(ctx,label,&ext);
        cairo_move_to(ctx,b.x+(b.w-ext.x_advance)*align/2,b.y+b.h/2+size*0.35);
        cairo_show_text(ctx,label);
        cairo_restore(ctx);
        free(label);
#else
        WCHAR *label=malloc(sizeof(WCHAR)*run->len);
        if (!label) continue;
        int n=MultiByteToWideChar(CP_UTF8,0,src,run->len,label,run->len);
        const int weights[]={400,500,600,700,400,300};
        HFONT font=CreateFontW(-(int)size,0,0,0,run->face<6?weights[run->face]:400,0,0,0,DEFAULT_CHARSET,
            OUT_DEFAULT_PRECIS,CLIP_DEFAULT_PRECIS,ANTIALIASED_QUALITY,DEFAULT_PITCH,run->face==4?L"Consolas":L"Segoe UI");
        HGDIOBJ before=SelectObject(dc,font);
        SetTextColor(dc,RGB(c[0],c[1],c[2]));
        RECT rect={(LONG)b.x,(LONG)b.y,(LONG)(b.x+b.w),(LONG)(b.y+b.h)};
        DrawTextW(dc,label,n,&rect,DT_SINGLELINE|DT_VCENTER|DT_NOPREFIX|align);
        SelectObject(dc,before); DeleteObject(font); free(label);
#endif
    }
#ifdef __linux__
    cairo_surface_flush(surface);
    int ok=cairo_status(ctx)==CAIRO_STATUS_SUCCESS;
    cairo_destroy(ctx); cairo_surface_destroy(surface);
    return ok;
#else
    GdiFlush(); memcpy(out,pixels,cap);
    SelectObject(dc,old); DeleteObject(bitmap); DeleteDC(dc);
    return 1;
#endif
#else
    return 0; // macOS uses native offscreen rendering.
#endif
}
