import assert from 'node:assert/strict'
import {execFileSync, spawnSync} from 'node:child_process'
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const workspace = readFileSync(new URL('../workspace.blood', import.meta.url), 'utf8')
const toolchain = workspace.match(/toolchain:\s*"([^"]+)"/)[1]
const cwd = mkdtempSync(join(tmpdir(), 'adria-kitmodel-'))
const env = {...process.env, BLOOD_TOOLCHAIN: toolchain}
function blood(...args) {
  execFileSync('blood', args, {cwd, env, stdio: 'inherit'})
}

try {
  // No Adria workspace, package lock, renderer or downloaded packages.
  for (const member of ['kitmodel','scene'])
    cpSync(new URL(`../${member}/`, import.meta.url), join(cwd, member), {recursive: true})
  cpSync(new URL('./fixtures/kitmodel/', import.meta.url), join(cwd, 'probe'), {recursive: true})
  writeFileSync(join(cwd, 'workspace.blood'),
    `Workspace { toolchain:"${toolchain}", members:["kitmodel","scene","probe"] }\n`)
  blood('load', '--stage-only', '.')

  const exe = join(cwd, process.platform === 'win32' ? 'native.exe' : 'native')
  blood('build', 'probe.main', '-o', exe)
  const native = spawnSync(exe, [], {cwd, stdio: 'inherit'})
  if (native.error) throw native.error
  assert.equal(native.signal, null, `Native probe terminated by ${native.signal}`)

  const wasm = join(cwd, 'probe.wasm')
  blood('build', 'probe', '--emit', 'cdylib', '--target', 'wasm32-unknown-unknown', '--wasm-stack-size', '4194304', '-o', wasm)
  const {instance} = await WebAssembly.instantiate(readFileSync(wasm))
  instance.exports.__wasm_call_ctors?.()
  const status = instance.exports.check_model()
  assert.equal(status, native.status, `WASM step ${status} differs from native step ${native.status}`)
  assert.equal(status, 0, `Both kitmodel probes failed at step ${status} in probe.blood`)
  console.log('kitmodel: isolated native and WASM probes passed')
} finally {
  rmSync(cwd, {recursive: true, force: true})
}
