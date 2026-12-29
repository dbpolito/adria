// Standalone Metal smoke test. Exercise both texture handoff paths without a window.
#include <assert.h>
#include "../../glass/mac/renderer.m"

static uint64_t frame(uint64_t owner, float phase, unsigned count, bool moving) {
    adria_optics_begin(owner,320,240,phase,0,1,0,0);
    for(unsigned i=0;i<count;i++) {
        adria_optics_pane(owner,32*(i%10),24*(i/10),28,20,6,3,0,0,160,240,1);
    }
    return adria_optics_render(owner,320,240,moving);
}

static NSData *pixels(uint64_t handle) {
    id<MTLTexture> image=(__bridge id<MTLTexture>)(void *)handle;
    id<MTLBuffer> bytes=[image.device newBufferWithLength:320*240*4 options:MTLResourceStorageModeShared];
    id<MTLCommandQueue> queue=[image.device newCommandQueue];
    id<MTLCommandBuffer> cmd=[queue commandBuffer];
    id<MTLBlitCommandEncoder> blit=[cmd blitCommandEncoder];
    [blit copyFromTexture:image sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(0,0,0)
        sourceSize:MTLSizeMake(320,240,1) toBuffer:bytes destinationOffset:0
        destinationBytesPerRow:320*4 destinationBytesPerImage:320*240*4];
    [blit endEncoding];
    [cmd commit];
    [cmd waitUntilCompleted];
    assert(cmd.status==MTLCommandBufferStatusCompleted);
    return [NSData dataWithBytes:bytes.contents length:bytes.length];
}

int main(void) {
    @autoreleasepool {
        uint64_t a=adria_optics_open(), b=adria_optics_open();
        assert(a && b && a!=b);
        uint64_t background=frame(b,0,0,false);
        NSData *plain=pixels(background);
        NSData *glass=pixels(frame(a,0,100,false));
        for(unsigned y=0;y<240;y++) {
            unsigned right=(320*y+160)*4;
            assert(!memcmp(plain.bytes+right,glass.bytes+right,160*4));
        }
        // Bottom row exercises panes past the inline Metal argument limit.
        unsigned at=(320*226+14)*4;
        assert(memcmp(plain.bytes+at,glass.bytes+at,4));
        for(unsigned i=1;i<96;i++) assert(frame(a,i/96.f,100,true));
        NSData *settled=pixels(frame(a,1,100,false));
        assert(frame(b,0,0,false)==background);
        assert([settled isEqualToData:pixels(frame(b,1,100,false))]);
        assert(frame(a,0,100,true));
        adria_optics_close(a);
        adria_optics_close(b);
    }
}
