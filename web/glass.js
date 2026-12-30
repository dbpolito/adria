// A separate canvas under Blood's transparent shape and text layers keeps
// the same compositor for WebGPU and Canvas 2D. It never receives input.
function glassLayer(surface) {
  let canvas, optics
  const frosts = []
  const reflections = []
  return {
    draw(frame, width, height) {
      const paper = frame.surfaces?.find(s => s.slotId >= 0x80000000 && s.slotId < 0x80000008)
      // Browser overlays sit above both the base canvas and HTML inputs.
      // Blur those layers before the panel's own labels and controls paint.
      const panels = paper ? frame.surfaces.filter(s => s.visible && s.slotId >= 0x80000008 && (s.slotId & 7) === 0) : []
      panels.forEach((panel,index) => {
        let frost = frosts[index]
        if (!frost) {
          frost = frosts[index] = document.createElement('div')
          frost.setAttribute('aria-hidden', 'true')
          frost.style.cssText = 'position:absolute;pointer-events:none;backdrop-filter:blur(12px)'
          surface.querySelector('#overlay').before(frost)
        }
        const [x,y,w,h] = panel.rect
        Object.assign(frost.style, {left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`,
          borderRadius:`${panel.radii[0]}px`,opacity:panel.opacity})
        frost.hidden = false
      })
      for (let i=panels.length;i<frosts.length;i++) frosts[i].hidden = true
      if (!paper) {
        for (const layer of reflections) layer.hidden = true
        if (canvas) canvas.hidden = true
        return
      }
      if (!canvas) {
        canvas = document.createElement('canvas')
        canvas.setAttribute('aria-hidden', 'true')
        canvas.id = 'aurora'
        surface.prepend(canvas)
      }
      if (!optics) {
        const bytes = Uint8Array.from(atob('GLASS_BINARY'), c => c.charCodeAt(0))
        optics = new WebAssembly.Instance(new WebAssembly.Module(bytes), {env:{sinf:Math.sin,powf:Math.pow}}).exports
      }
      canvas.hidden = false
      const ratio = Math.min(1, 1600 / width, 1200 / height)
      const w = Math.max(1, Math.floor(width * ratio)), h = Math.max(1, Math.floor(height * ratio))
      const resized = canvas.width !== w || canvas.height !== h
      if (resized) {
        canvas.width = w
        canvas.height = h
      }
      let ptr
      try {
        optics.start(width, height, paper.slotId & 7)
        for (const halo of frame.snapshot?.halos ?? []) optics.halo(...halo)
        for (const p of frame.surfaces) {
          // Rounded overlays still use the optical rim. Flush frost needs
          // only the DOM blur, so leave the moving panes behind it intact.
          if (p.visible && p.slotId >= 0x80000008 && ((p.slotId & 7) !== 0 || p.radii[0] > 0))
            optics.place(...p.rect, p.radii[0], p.slotId >= 0xc0000000 ? 8 : p.slotId & 7, ...p.clip, p.opacity)
        }
        ptr = optics.paint(w, h)
      } catch (error) {
        // An exception escaping a Wasm export can leave an abandoned frame.
        optics = null
        throw error
      }
      if (ptr) {
        const rgba = new Uint8ClampedArray(optics.memory.buffer, ptr, w*h*4)
        canvas.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0)
        // Sample the same optical texture above the blur and below the
        // control labels. A later popover must still frost this reflection.
        let index = 0, panel = 0, behind = null
        for (const p of frame.surfaces) {
          if (!p.visible || p.slotId < 0x80000008) continue
          if ((p.slotId & 7) === 0) { behind = frosts[panel++]; continue }
          const finish=p.slotId & 7
          if (!p.overlay || finish<2 || finish>4) continue
          const [x,y,rw,rh] = p.rect
          let layer = reflections[index++]
          if (!layer) {
            layer = document.createElement('canvas')
            layer.className = 'reflection'
            layer.setAttribute('aria-hidden','true')
            layer.style.cssText = 'position:absolute;pointer-events:none'
            reflections.push(layer)
          }
          if (behind && layer.previousSibling !== behind) behind.after(layer)
          else if (!behind && !layer.parentNode) surface.querySelector('#overlay').before(layer)
          behind = layer
          layer.hidden = false
          Object.assign(layer.style,{left:`${x}px`,top:`${y}px`,width:`${rw}px`,height:`${rh}px`,
            borderRadius:`${p.radii[0]}px`,opacity:p.opacity})
          if (layer.width !== Math.ceil(rw)) layer.width = Math.ceil(rw)
          if (layer.height !== Math.ceil(rh)) layer.height = Math.ceil(rh)
          layer.getContext('2d').drawImage(canvas,x*w/width,y*h/height,rw*w/width,rh*h/height,0,0,layer.width,layer.height)
        }
        for (;index<reflections.length;index++) reflections[index].hidden = true
      }
    },
    close() {
      canvas?.remove()
      for (const list of [frosts,reflections]) { list.forEach(el=>el.remove()); list.length=0 }
      canvas = optics = null
    },
  }
}
