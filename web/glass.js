// A separate canvas under Blood's transparent shape and text layers keeps
// the same compositor for WebGPU and Canvas 2D. It never receives input.
function glassLayer(surface) {
  let canvas, optics, frost
  return {
    draw(frame, width, height) {
      const paper = frame.surfaces?.find(s => s.slotId >= 0x80000000 && s.slotId < 0x80000008)
      // Browser overlays sit above both the base canvas and HTML inputs.
      // Blur those layers before the panel's own labels and controls paint.
      const panel = paper && frame.surfaces.find(s => s.visible && s.slotId >= 0x80000008 && (s.slotId & 7) === 0)
      if (panel) {
        if (!frost) {
          frost = document.createElement('div')
          frost.setAttribute('aria-hidden', 'true')
          frost.style.cssText = 'position:absolute;pointer-events:none;backdrop-filter:blur(12px)'
          surface.querySelector('#overlay').before(frost)
        }
        const [x,y,w,h] = panel.rect
        Object.assign(frost.style, {left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`,
          borderRadius:`${panel.radii[0]}px`,opacity:panel.opacity})
        frost.hidden = false
      } else if (frost) frost.hidden = true
      if (!paper) {
        if (canvas) canvas.hidden = true
        return
      }
      if (!canvas) {
        canvas = document.createElement('canvas')
        canvas.setAttribute('aria-hidden', 'true')
        canvas.id = 'aurora'
        surface.prepend(canvas)
        const bytes = Uint8Array.from(atob('GLASS_BINARY'), c => c.charCodeAt(0))
        optics = new WebAssembly.Instance(new WebAssembly.Module(bytes), {env:{sinf:Math.sin}}).exports
      }
      canvas.hidden = false
      const ratio = Math.min(1, 1600 / width, 1200 / height)
      const w = Math.max(1, Math.floor(width * ratio)), h = Math.max(1, Math.floor(height * ratio))
      const resized = canvas.width !== w || canvas.height !== h
      if (resized) {
        canvas.width = w
        canvas.height = h
      }
      optics.start(width, height, paper.slotId & 7)
      for (const p of frame.surfaces) {
        if (p.visible && p.slotId >= 0x80000008)
          optics.place(...p.rect, p.radii[0], p.slotId & 7, ...p.clip, p.opacity)
      }
      const ptr = optics.paint(w, h)
      if (ptr) {
        const rgba = new Uint8ClampedArray(optics.memory.buffer, ptr, w*h*4)
        canvas.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0)
      }
    },
    close() { canvas?.remove(); frost?.remove(); canvas = optics = frost = null },
  }
}
