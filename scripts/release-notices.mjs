// Run after npm ci, before archiving (and before signing if staging inside an app).
import {copyFileSync, mkdirSync, readFileSync} from 'node:fs'
import {dirname, join} from 'node:path'

const [target, destination] = process.argv.slice(2)
if (!['linux-x86_64', 'macos-arm64'].includes(target) || !destination || process.argv.length !== 4) {
  throw Error('Usage: node scripts/release-notices.mjs <linux-x86_64|macos-arm64> <package-directory>')
}

const root = dirname(import.meta.dirname)
const read = file => readFileSync(join(root, file), 'utf8')
function check(ok, name) {
  if (!ok) throw Error(`Review release notices for ${name} before packaging`)
}

// Blood's LICENSE also matches the pinned PsychoScript LICENSE and the
// Blood v0.0.19 regex dependency byte for byte. Keep Blood's complete notices.
const commits = [...read('package.lock').matchAll(/commit: "([^"]+)"/g)]
check(commits.length && commits.every(([,sha]) => sha === 'c3b7430d145ebedb7248e0b92a86780d14c8c211'), 'Blood')
check(read('scripts/build-worker.mjs').includes('336a8a58be83523a3045b5095ba48cc81cdfa249'), 'PsychoScript')
check(read('docs/assets/live/LUCIDE.txt') === read('node_modules/lucide-static/LICENSE'), 'Lucide')

// The npm tarball omits both notice files. From cfworker/cfworker
// 2469ac93befbd7540150676f107b1d2c90a953c8: LICENSE.md and the punycode.js
// and Ajv sections of THIRD_PARTY_NOTICES.md. format.ts also cites Perini.
const schema = 'node_modules/@cfworker/json-schema'
check(JSON.parse(read('package-lock.json')).packages[schema]?.version === '4.2.0' &&
  JSON.parse(read(`${schema}/package.json`)).version === '4.2.0', '@cfworker/json-schema')
const notices = [
  'Blood-THIRD-PARTY-NOTICES.md', 'UNICODE-LICENSE.txt',
  'cfworker-json-schema.txt', 'cfworker-THIRD_PARTY_NOTICES.md', 'Diego-Perini-URL.txt',
]

if (target === 'linux-x86_64') {
  // gfx-rs/wgpu-native LICENSE.MIT and dependencies, including the Rust
  // runtime identified by /rustc/<commit> paths in the pinned Linux .so.
  check(read('scripts/linux-wgpu').includes('/v29.0.1.1/'), 'wgpu-native')
  notices.push('Wayland.txt', 'wgpu-native.txt', 'wgpu-dependencies.txt', 'Rust.txt', 'Rust-compiler-builtins.txt')
}

const licenses = join(destination, 'licenses')
mkdirSync(licenses, {recursive: true})
copyFileSync(join(root, 'LICENSE'), join(destination, 'LICENSE'))
for (const name of ['LICENSE.txt', 'LUCIDE.txt']) {
  copyFileSync(join(root, 'docs/assets/live', name), join(licenses, name))
}
copyFileSync(join(licenses, 'LICENSE.txt'), join(licenses, 'PsychoScript.txt'))
copyFileSync(join(root, 'node_modules/esbuild/LICENSE.md'), join(licenses, 'esbuild.md'))
for (const name of notices) copyFileSync(join(import.meta.dirname, 'notices', name), join(licenses, name))
