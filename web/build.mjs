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
    ...sources.map(name => join(root, name)),
    ...globSync('*.txt', {cwd: web}).map(name => join(web, name)),
    import.meta.filename, join(root,'scripts/workspace.mjs'), worker, join(root, 'scripts/worker.blood.in'),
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
    std.hot.box_put(id,move p)
    n
}
`
}
writeFileSync(join(src, 'app/surface.blood'), surface)
const lock = join(src, 'package.lock')
if (!existsSync(lock)) execFileSync('blood', ['pkg', 'lock'], {cwd: src, stdio: 'inherit'})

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
execFileSync('blood', [
  'build', 'adria', '--emit', 'cdylib', '--target', 'wasm32-unknown-unknown', '-o', join(out, 'surface.wasm'),
], {cwd: src, env, stdio: 'inherit'})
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
    // The upstream mirror handles Escape but returns early for other text keys.
    // Give single-line fields the same Return binding as native v.on_key.
    splice("      if (e.target.isComposing?.()) return", `      if (e.target.isComposing?.()) return
      if (e.key === 'Enter' && !e.shiftKey && e.target.tagName === 'INPUT' && isEditableTarget(e.target) && inAccess(e.target)) {
        e.preventDefault()
        if (!e.repeat) send(ev.key, 0, 13)
        return
      }`)
    splice("if (frame.wakeup.kind === 'now') {", "if (frame.snapshot.moving || frame.wakeup.kind === 'now') {")
    splice('  runtimeReady = true', `  runtimeReady = true
  opts.ready?.((scene,light) => { ui.scene(scene,light); if (width) send() })`)
    splice('      sync(frame, type === ev.down)', `      sync(frame, type === ev.down)
      opts.update?.(frame.snapshot)`)
    code = code.split("if (typeof document !== 'undefined' && document.getElementById('surface'))")[0]
  }
  writeFileSync(join(out, `${name}.js`), code)
}

// Cached Blood outputs can retain their original timestamps.
if (!uiOnly) {
  const now = new Date()
  for (const asset of ['surface.wasm', 'worker.wasm']) utimesSync(join(out, asset), now, now)
}
