// Standalone renderer. No Blood headers, engine internals or shader replacements.
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#import <MetalPerformanceShaders/MetalPerformanceShaders.h>
#include <simd/simd.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
static const char source[] = {
#embed "glass.metal.inc" suffix(,)
0
};

typedef struct { simd_float4 bounds, material, clip; } Pane;
typedef struct { simd_float4 view, options; } Scene;

// One owner per window. Only the UI thread accesses these objects.
@interface AdriaOptics : NSObject {
@public
    Scene scene, previous;
    NSMutableData *panes;
    NSData *submitted;
    id<MTLDevice> device;
    id<MTLCommandQueue> queue;
    id<MTLComputePipelineState> paint, composite;
    MPSImageGaussianBlur *diffuse;
    id<MTLTexture> paper, soft, last, pending;
    id<MTLCommandBuffer> flight;
    BOOL softValid;
}
@end

@implementation AdriaOptics
- (id<MTLComputePipelineState>)pipeline:(id<MTLLibrary>)lib name:(NSString *)name {
    NSError *error=nil;
    id<MTLFunction> fn=[lib newFunctionWithName:name];
    if(!fn) return nil;
    id<MTLComputePipelineState> p=[device newComputePipelineStateWithFunction:fn error:&error];
    if(!p) NSLog(@"Adria Glass %@",error);
    return p;
}
- (BOOL)setup {
    panes=[NSMutableData data];
    device=MTLCreateSystemDefaultDevice();
    queue=[device newCommandQueue];
    NSError *err=nil;
    id<MTLLibrary> library=[device newLibraryWithSource:@(source) options:nil error:&err];
    if(!library) { NSLog(@"Adria Glass %@",err); return NO; }
    paint=[self pipeline:library name:@"backdrop"];
    composite=[self pipeline:library name:@"glass"];
    return paint && composite && queue;
}
- (id<MTLTexture>)texture:(NSUInteger)w height:(NSUInteger)h output:(BOOL)output {
    MTLTextureDescriptor *d=[MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatRGBA8Unorm width:w height:h mipmapped:NO];
    d.storageMode=MTLStorageModePrivate;
    d.usage=MTLTextureUsageShaderRead|MTLTextureUsageShaderWrite|(output?MTLTextureUsagePixelFormatView:0);
    return [device newTextureWithDescriptor:d];
}
- (BOOL)encode:(id<MTLCommandBuffer>)cb pipeline:(id<MTLComputePipelineState>)p output:(id<MTLTexture>)out {
    id<MTLComputeCommandEncoder> e=[cb computeCommandEncoder];
    if(!e) return NO;
    [e setComputePipelineState:p];
    [e setBytes:&scene length:sizeof(scene) atIndex:0];
    [e setTexture:out atIndex:0];
    if(p==composite) {
        if(panes.length>4096) {
            id<MTLBuffer> buffer=[device newBufferWithBytes:panes.bytes length:panes.length options:MTLResourceStorageModeShared];
            if(!buffer) { [e endEncoding]; return NO; }
            [e setBuffer:buffer offset:0 atIndex:1];
        } else if(panes.length) {
            [e setBytes:panes.bytes length:panes.length atIndex:1];
        } else {
            Pane empty={0};
            [e setBytes:&empty length:sizeof(empty) atIndex:1];
        }
        [e setTexture:paper atIndex:1];
        [e setTexture:softValid ? soft : paper atIndex:2];
    }
    [e dispatchThreads:MTLSizeMake(out.width,out.height,1) threadsPerThreadgroup:MTLSizeMake(16,16,1)];
    [e endEncoding];
    return YES;
}

- (BOOL)finish {
    [flight waitUntilCompleted];
    if(flight.status!=MTLCommandBufferStatusCompleted) { NSLog(@"Adria Glass %@",flight.error); return NO; }
    last=pending;
    pending=nil;
    flight=nil;
    return YES;
}

- (id<MTLTexture>)render:(NSUInteger)w height:(NSUInteger)h moving:(BOOL)moving {
    if(!w || !h || w>16384 || h>16384 || scene.view.x<=0 || scene.view.y<=0) return nil;
    BOOL resize=!paper || paper.width!=w || paper.height!=h;
    BOOL samePanes=[submitted isEqualToData:panes];
    Scene aligned=previous;
    aligned.view.z=scene.view.z;
    // Only light animation can reuse a slightly older completed texture.
    // Geometry, material changes and captures must match the current layout.
    BOOL animate=moving && last && !resize && samePanes && !memcmp(&aligned,&scene,sizeof(scene));
    if(flight) {
        if(animate && flight.status<MTLCommandBufferStatusCompleted) return last;
        if(![self finish]) return nil;
    }
    if(!resize && samePanes && !memcmp(&previous,&scene,sizeof(scene))) return last;
    if(resize) {
        paper=[self texture:w height:h output:NO];
        soft=nil;
    }
    if(resize || previous.view.x!=scene.view.x) diffuse=nil;
    id<MTLTexture> out=[self texture:w height:h output:YES];
    id<MTLCommandBuffer> cb=[queue commandBuffer];
    if(!cb || !out || !paper) return nil;
    if(resize || previous.options.w!=scene.options.w || memcmp(&previous.view,&scene.view,sizeof(scene.view))) {
        if(![self encode:cb pipeline:paint output:paper]) return nil;
        softValid=NO;
    }
    if(!softValid && scene.options.x && !scene.options.y) {
        if(!soft) soft=[self texture:w height:h output:NO];
        if(!diffuse) {
            diffuse=[[MPSImageGaussianBlur alloc] initWithDevice:device sigma:10.0f*w/scene.view.x];
            diffuse.edgeMode=MPSImageEdgeModeClamp;
        }
        if(!soft || !diffuse) return nil;
        [diffuse encodeToCommandBuffer:cb sourceTexture:paper destinationTexture:soft];
        softValid=YES;
    }
    if(![self encode:cb pipeline:composite output:out]) return nil;
    pending=[out newTextureViewWithPixelFormat:MTLPixelFormatRGBA8Unorm_sRGB];
    if(!pending) return nil;
    if(!samePanes) submitted=[panes copy];
    previous=scene;
    flight=cb;
    [cb commit];
    if(!animate && ![self finish]) return nil;
    return last;
}
@end

// Portable hosts copy pixels; Metal binds the texture directly.
uint64_t adria_optics_pixels(uint64_t handle,uint64_t w,uint64_t h,uint64_t bgra,uint8_t *dst,uint64_t cap) { return 0; }
uint64_t adria_optics_open(void) {
    AdriaOptics *o=[AdriaOptics new];
    return [o setup] ? (uintptr_t)(__bridge_retained void *)o : 0;
}
void adria_optics_begin(uint64_t handle,float w,float h,float phase,uint64_t theme,uint64_t blur,uint64_t flat,uint64_t lines) {
    AdriaOptics *o=(__bridge AdriaOptics *)(void *)handle;
    o->panes.length=0;
    o->scene=(Scene){{w,h,phase,(float)theme},{(float)blur,(float)flat,0,(float)lines}};
}
void adria_optics_pane(uint64_t handle,float x,float y,float w,float h,float radius,uint64_t kind,
                       float cx,float cy,float cw,float ch,float opacity) {
    AdriaOptics *o=(__bridge AdriaOptics *)(void *)handle;
    Pane p={{x,y,w,h},{radius,(float)kind,opacity,0},{cx,cy,cw,ch}};
    [o->panes appendBytes:&p length:sizeof(p)];
    o->scene.options.z+=1;
}
uint64_t adria_optics_render(uint64_t handle,uint64_t w,uint64_t h,uint64_t moving) {
    @autoreleasepool {
        AdriaOptics *o=(__bridge AdriaOptics *)(void *)handle;
        return (uintptr_t)(__bridge void *)[o render:w height:h moving:moving!=0];
    }
}
void adria_optics_close(uint64_t handle) {
    AdriaOptics *o=(__bridge_transfer AdriaOptics *)(void *)handle;
    if(o->flight) [o finish];
}
