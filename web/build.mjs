// Compile Adria's renderers and message handler with the Blood browser host.
import {execFileSync} from 'node:child_process'
import {
  accessSync, constants, copyFileSync, existsSync, globSync, mkdirSync,
  readFileSync, statSync, unlinkSync, utimesSync, writeFileSync,
} from 'node:fs'
import {homedir} from 'node:os'
import {delimiter, dirname, join} from 'node:path'
import {sources, stageWorkspace} from '../scripts/workspace.mjs'

const web = import.meta.dirname
const root = dirname(web)
const src = join(web, 'build')
const out = join(root, 'docs/assets/live')
const worker = join(root, 'scripts/build-worker.mjs')
const hostModules = ['render', 'editor', 'abi', 'trap', 'host', 'window']
const uiOnly = process.argv.includes('--ui')
const read = path => readFileSync(path, 'utf8').replace(/\r\n?/g, '\n')

if (process.argv.includes('--if-needed')) {
  const inputs = [
    join(root,'glass/portable.c'), join(web,'glass.js'),
    ...sources.map(name => join(root, name)),
    ...globSync('*.txt', {cwd: web}).map(name => join(web, name)),
    import.meta.filename, join(root,'package.lock'), join(root,'scripts/workspace.mjs'), worker, join(root, 'scripts/worker.blood.in'),
    ...globSync('scripts/*.js', {cwd: root}).map(name => join(root, name)),
  ]
  const stamp = Math.max(...inputs.map(path => statSync(path).mtimeMs))
  const outputs = ['surface.wasm', 'worker.wasm', 'ui.wgsl', ...hostModules.map(name => `${name}.js`)]
  if (outputs.every(name => statSync(join(out, name), {throwIfNoEntry: false})?.mtimeMs >= stamp)) {
    process.exit(0)
  }
}

stageWorkspace(src)
mkdirSync(out, {recursive: true})
copyFileSync(join(web, 'package.txt'), join(src, 'app/package.blood'))
let surface = read(join(web, 'surface.txt'))
const readers = {
  quads: 'QuadInst', tris: 'TriInst', icons: 'IconRun', runs: 'TextRun', glyphs: 'GlyphInst',
  strokes: 'StrokeInst', images: 'ImageInst', clips: 'ClipRect', text: 'u8', controls: 'A11yNode',
  names: 'u8', surfaces: 'ui.web.SurfaceWire',
}
for (const [name, type] of Object.entries(readers)) {
  const element = /^[A-Z]/.test(type) ? `ui.engine.${type}` : type
  surface += `
@export("read_surface_${name}")
pub fn read_${name}(id:u64,mut out:[${element}]) -> u32 {
    let p = std.hot.box_take<Preview>(id)
    let n = p.surface.copy_${name}(mut out)
    ${name==='surfaces'?'pane_opacity(p.surface.win,mut out,n)':''}
    std.hot.box_put(id,move p)
    n
}
`
}
writeFileSync(join(src, 'app/surface.blood'), surface)
const lock = join(src, 'package.lock')
const uiRef = read(join(root,'package.lock')).match(/name: "ui"[^}]*?ref: "([^"]+)"/)[1]
const locked = existsSync(lock) ? read(lock) : ''
if (!locked.includes('name: "bsqlite"') || locked.match(/name: "ui"[^}]*?ref: "([^"]+)"/)?.[1] !== uiRef ||
    locked.match(/name: "ui\.doc"[^}]*?ref: "([^"]+)"/)?.[1] !== uiRef)
  execFileSync('blood', ['pkg', existsSync(lock) ? 'update' : 'lock'], {cwd: src, stdio: 'inherit'})

function onPath(command) {
  return (process.env.PATH ?? '/bin:/usr/bin').split(delimiter).some(dir => {
    const file = join(dir, command)
    try {
      accessSync(file, constants.X_OK)
      return !statSync(file).isDirectory()
    } catch {
      return false
    }
  })
}

const env = {...process.env}
const clang = '/opt/homebrew/opt/llvm@22/bin/clang'
if (existsSync(clang)) env.BLOOD_CC ??= clang
if (!env.BLOOD_WASM_LD && !onPath('wasm-ld')) {
  const pattern = '.rustup/toolchains/*/lib/rustlib/*/bin/gcc-ld/wasm-ld'
  for (const file of globSync(pattern, {cwd: homedir()})) {
    const ld = join(homedir(), file)
    if (/LLD 2[3-9]\./.test(execFileSync(ld, ['--version'], {encoding: 'utf8'}))) {
      env.BLOOD_WASM_LD ??= ld
      break
    }
  }
}

function buildWorker() {
  execFileSync(process.execPath, [worker, '--wasm'], {env, stdio: 'inherit'})
}
if (process.argv.includes('--worker')) {
  buildWorker()
  process.exit(0)
}
// Nested sidebar, split and card layouts exceed Blood's default 1 MiB
// Wasm stack. Reserve more space for the renderer only.
const rendererEnv = {...env}
if (process.platform !== 'win32') {
  const linker = join(src, 'surface-ld')
  writeFileSync(linker, '#!/bin/sh\nexec "$ADRIA_WASM_LD" "$@" -z stack-size=4194304\n', {mode:0o755})
  rendererEnv.ADRIA_WASM_LD = env.BLOOD_WASM_LD || 'wasm-ld'
  rendererEnv.BLOOD_WASM_LD = linker
}
execFileSync('blood', [
  'build', 'adria', '--emit', 'cdylib', '--target', 'wasm32-unknown-unknown', '-o', join(out, 'surface.wasm'),
], {cwd: src, env:rendererEnv, stdio: 'inherit'})
if (!uiOnly) buildWorker()

// Use the exact host and shader shipped with the locked compiler packages.
const cache = join(process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'blood/v1/pkgs')
const deps = new Map()
for (const [, name, hash] of read(lock).matchAll(/name: "([^"]+)"[^}]*?hash: "blake3:([a-f0-9]+)"/g)) {
  deps.set(name, hash)
}
const host = join(cache, deps.get('ui.web'), 'js')
// Blood cache files are read-only. Replace older copies and keep the output writable.
const shader = join(out, 'ui.wgsl')
const shaderBytes = readFileSync(join(cache, deps.get('ui'), 'linux/shaders.wgsl.inc'))
if (existsSync(shader)) unlinkSync(shader)
writeFileSync(shader, shaderBytes)
for (const name of hostModules) {
  let code = read(join(host, `${name}.js`))
  function splice(needle, replacement) {
    if (code.split(needle).length !== 2) throw Error(`Unexpected ui.web version: ${needle}`)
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
      if (!guard(() => e.load_scene(handle,p,data.length,+light))) throw Error('Invalid component or state. Check the schema below.')
    },`)
    splice('const hv = new DataView', `ensurePlane(planes.input, 589824)
        const n = e.read_state(handle,planes.input.ptr,589824)
        if (!n) throw Error('State snapshot exceeds 576 KiB')
        const snapshot = JSON.parse(decoder.decode(new Uint8Array(e.memory.buffer,planes.input.ptr,n)))
        const hv = new DataView`)
    splice('          abi,', '          abi, snapshot,')
  }
  if (name === 'host') {
    // Link the same portable compositor used by the Linux desktop. Keep it
    // inside the host so static embeds need no additional URL or fetch.
    const object = join(src,'glass.o'), binary = join(src,'glass.wasm')
    execFileSync(env.BLOOD_CC || 'clang', ['--target=wasm32','-ffreestanding','-mbulk-memory','-O3',
      '-c',join(root,'glass/portable.c'),'-o',object])
    execFileSync(env.BLOOD_WASM_LD || 'wasm-ld', ['--no-entry','--allow-undefined',
      '--export=start','--export=place','--export=paint',object,'-o',binary])
    splice('  const fixedHeight = surface.dataset.height', `  const glass = glassLayer(surface)
  const fixedHeight = surface.dataset.height`)
    splice('  function paint(frame) {', `  function paint(frame) {
    glass.draw(frame, width, height)`)
    splice('    tornDown = true', '    tornDown = true\n    glass.close()')
    splice("surface.querySelectorAll('canvas')", "surface.querySelectorAll('canvas:not(#aurora,.reflection)')")
    splice('  let modalOpen = false', '  let findingApps = false, modalOpen = false')
    splice('  let announcer = createAnnouncer(null, null)', `  let lastNotice = ''
  let announcer = createAnnouncer(null, null)`)
    splice('    const wasPointer = !!(getPointerMode && getPointerMode())', `    if (modalOpen && e.key === 'Tab') {
      const controls = [...accessOverlay.querySelectorAll('button,input')]
        .filter(b => !b.disabled && b.tabIndex >= 0 && b.dataset.offscreen !== '1')
      const first = controls[0], last = controls.at(-1)
      if (!first || e.target === accessOverlay || e.target === (e.shiftKey ? first : last)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first)?.focus()
        return
      }
    }
    const wasPointer = !!(getPointerMode && getPointerMode())`)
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
    // Blood forwards Return and Escape. Also navigate the open search list.
    splice("    if (isTextTarget(e.target)) {\n      if (e.target.isComposing?.() || e.keyCode === 229) return", `    if (e.target.isComposing?.() || e.keyCode === 229) return
    if (accessOverlay.contains(e.target) && (e.key === 'ArrowUp' || e.key === 'ArrowDown')
        && (findingApps || !isTextTarget(e.target) || e.target.getAttribute('aria-label') === 'Search options')) {
      e.preventDefault()
      send(ev.key, 0, e.key === 'ArrowUp' ? 63232 : 63233)
      return
    }
    if (isTextTarget(e.target)) {`)
    splice("if (frame.wakeup.kind === 'now') {", "if (frame.snapshot.moving || frame.wakeup.kind === 'now') {")
    splice('  runtimeReady = true', `  runtimeReady = true
  opts.ready?.((scene,light) => { ui.scene(scene,light); if (width) send() })`)
    splice('      sync(frame, type === ev.down)', `      sync(frame, type === ev.down)
      const invalid = frame.snapshot.fields?.find(f => f.error)
      const notice = invalid ? (invalid.label || invalid.name) + ': ' + invalid.error : frame.snapshot.notice || ''
      if (notice && notice !== lastNotice) announcer.announce(notice, !invalid)
      lastNotice = notice
      opts.update?.(frame.snapshot)`)
    code = code.split("if (typeof document !== 'undefined' && document.getElementById('surface'))")[0]
    code += '\n' + read(join(web,'glass.js')).replace('GLASS_BINARY',readFileSync(binary).toString('base64'))
  }
  writeFileSync(join(out, `${name}.js`), code)
}

// Cached Blood outputs can retain their original timestamps.
if (!uiOnly) {
  const now = new Date()
  for (const asset of ['surface.wasm', 'worker.wasm']) utimesSync(join(out, asset), now, now)
}
