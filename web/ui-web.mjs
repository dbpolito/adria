// Adria additions to the locked ui.web browser host. Each anchor must be
// unique so that a changed upstream hook fails the build at the affected module.
export function adaptBrowserModule(name, code, glass) {
  function splice(needle, replacement) {
    if (code.split(needle).length !== 2) throw Error(`Unexpected ui.web ${name} version: ${needle}`)
    code = code.replace(needle, replacement)
  }
  if (name === 'window') {
    splice('        slotId: d.getUint32(SURFACE.slotId, true),', `        slotId: d.getUint32(SURFACE.slotId, true),
        opacity: d.getUint32(SURFACE.pad0, true) / 255,`)
    splice('get dead() { return dead },', `get dead() { return dead },
    scene(text, light) {
      const data = encoder.encode(text)
      if (data.length > 524288) throw Error('Scene exceeds 512 KiB')
      ensurePlane(planes.input, data.length)
      const p = planes.input.ptr
      new Uint8Array(e.memory.buffer,p,data.length).set(data)
      if (!callExport(() => e.load_scene(handle,p,data.length,+light))) throw Error('Invalid component or state. Check the schema below.')
    },`)
    splice('const hv = new DataView', `ensurePlane(planes.input, 589824)
        const n = callExport(() => e.read_state(handle,planes.input.ptr,589824))
        if (!n) throw Error('State snapshot exceeds 576 KiB')
        const snapshot = JSON.parse(decoder.decode(new Uint8Array(e.memory.buffer,planes.input.ptr,n)))
        const hv = new DataView`)
    splice('          abi,', '          abi, snapshot,')
  }
  if (name === 'render') {
    // Blood reserves multiline bounds, but ui.web sends one string to fillText.
    splice('      ink.fillText(text, tx, cy)', `      if (align === 1 && h >= size * 2 && text.includes(' ') && ink.measureText(text).width > w) {
        const lines = []
        let line = ''
        for (const word of text.split(' ')) {
          const next = line ? line + ' ' + word : word
          if (line && ink.measureText(next).width > w) {
            lines.push(line)
            line = word
          } else line = next
        }
        lines.push(line)
        const step = h / lines.length
        if (step >= size) {
          lines.forEach((line, i) => ink.fillText(line, tx, cy + (i - (lines.length - 1) / 2) * step))
          return
        }
      }
      ink.fillText(text, tx, cy)`)
  }
  if (name === 'host') {
    // Blood ui.engine.WHEEL_NOTCH / WHEEL_PAGE. Embedded previews use
    // synchronous frame changes to decide whether to scroll the outer page.
    splice('  function dispatchScroll(movePt, sx, sy) {', `  function dispatchScroll(movePt, sx, sy, mode = 0) {
    const notch = captureScroll && (mode === 1 || mode === 2)
    const wheelMods = (notch ? 0x00800000 : 0) | (mode === 2 ? 0x01000000 : 0)`)
    splice('send(ev.scroll, 0, sx, sy, now)', 'send(ev.scroll, wheelMods, sx, sy, now)')
    splice('dispatchScroll(readPoint(e), sx, sy)', 'dispatchScroll(readPoint(e), sx, sy, e.deltaMode)')
    splice('  const fixedHeight = surface.dataset.height', `  const glass = glassLayer(surface)
  const fixedHeight = surface.dataset.height`)
    splice('  function paint(frame) {', `  function paint(frame) {
    glass.draw(frame, width, height)`)
    splice('    tornDown = true', '    tornDown = true\n    glass.close()')
    splice("surface.querySelectorAll('canvas')", "surface.querySelectorAll('canvas:not(#aurora,.reflection)')")
    splice('  let modalOpen = false', '  let findingApps = false, modalOpen = false')
    splice('  let announcer = createAnnouncer(null, null)', `  let lastNotice = ''
  let announcer = createAnnouncer(null, null)`)
    const keyGuard = `    const wasPointer = !!(getPointerMode && getPointerMode())
    if (isTextTarget(e.target)) {
      if (isNodeComposing(e.target) || e.keyCode === 229) {
        noteTab(false)
        return
      }`
    splice(keyGuard, `    const wasPointer = !!(getPointerMode && getPointerMode())
    if (e.keyCode === 229 || (isTextTarget(e.target) && isNodeComposing(e.target))) {
      noteTab(false)
      return
    }
    if (modalOpen && e.key === 'Tab') {
      const controls = [...accessOverlay.querySelectorAll('button,input')]
        .filter(b => !b.disabled && b.tabIndex >= 0 && b.dataset.offscreen !== '1')
      const first = controls[0], last = controls.at(-1)
      if (!first || e.target === accessOverlay || e.target === (e.shiftKey ? first : last)) {
        noteTab(false)
        setClass('pointer-focus', false)
        e.preventDefault()
        ;(e.shiftKey ? last : first)?.focus()
        return
      }
    }
    if (accessOverlay.contains(e.target) && (e.key === 'ArrowUp' || e.key === 'ArrowDown')
        && (findingApps || !isTextTarget(e.target) || e.target.getAttribute('aria-label') === 'Search options')) {
      noteTab(false)
      setClass('pointer-focus', false)
      e.preventDefault()
      send(ev.key, 0, e.key === 'ArrowUp' ? 63232 : 63233)
      return
    }
    if (isTextTarget(e.target)) {`)
    splice('      const noMod = !e.metaKey && !e.ctrlKey && !e.altKey', `      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && !e.isComposing &&
          !e.defaultPrevented && e.key.toLowerCase() === 'p' && lastFrame?.snapshot?.canFindApps &&
          (inSurface(e.target) || isRootTarget(e.target))) {
        e.preventDefault()
        if (isRootTarget(e.target)) surface.focus({preventScroll:true})
        send(ev.key, 1, 112)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && !e.isComposing &&
          !e.defaultPrevented && (inSurface(e.target) || isRootTarget(e.target)) &&
          lastFrame?.snapshot.fields?.some(f => f.shortcut === e.key.toLowerCase())) {
        e.preventDefault()
        send(ev.key, 3, e.key.toLowerCase().codePointAt(0))
        return
      }
      const noMod = !e.metaKey && !e.ctrlKey && !e.altKey`)
    splice('      const live = new Set()', `      const live = new Set()
      findingApps = !!frame.snapshot.findingApps
      const fields = new Map()
      for (const field of frame.snapshot.fields ?? []) {
        // Avoid assigning another field's feedback to duplicate placeholders.
        fields.set(field.name, fields.has(field.name) ? null : field)
      }`)
    splice('        if (b.ariaLabel !== c.name) b.ariaLabel = c.name', `        const field = input && fields.get(c.name)
        const label = field?.label || c.name
        if (b.ariaLabel !== label) b.ariaLabel = label
        if (input) {
          b.placeholder = c.name
          if (field?.error) b.setAttribute('aria-invalid', 'true')
          else b.removeAttribute('aria-invalid')
        }`)
    splice("const desc = !input && c.value", "const desc = input ? (field?.error || field?.help || '') : c.value")
    splice("if (frame.wakeup.kind === 'now') {", "if (frame.snapshot.moving || frame.wakeup.kind === 'now') {")
    splice('  runtimeReady = true', `  runtimeReady = true
  opts.ready?.((scene,light) => { ui.scene(scene,light); if (width) send() })`)
    splice('      sync(frame, type === ev.down)', `      sync(frame, type === ev.down)
      const invalid = frame.snapshot.fields?.find(f => f.error)
      const notice = invalid ? (invalid.label || invalid.name) + ': ' + invalid.error : frame.snapshot.notice || ''
      if (notice && notice !== lastNotice) announcer.announce(notice, !invalid)
      lastNotice = notice
      opts.update?.(frame.snapshot)`)
    const bootstrap = "if (typeof document !== 'undefined' && document.getElementById('surface'))"
    if (code.split(bootstrap).length !== 2) throw Error('Unexpected ui.web host bootstrap')
    code = code.slice(0, code.indexOf(bootstrap)) + '\n' + glass
  }
  return code
}
