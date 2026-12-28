// Build the isolated VM with the same Blood toolchain as the host.
import {execFileSync, spawnSync} from "node:child_process"
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs"
import {homedir, tmpdir} from "node:os"
import {dirname, join} from "node:path"
import {embedSdk} from "./primitives.js"
import {buildSync} from "esbuild"
import {authorData} from "./author.mjs"

const root = dirname(import.meta.dirname)
const wasm = process.argv.includes("--wasm")
const windows = process.platform === "win32"
const rev = "336a8a58be83523a3045b5095ba48cc81cdfa249"
const cache = join(process.env.XDG_CACHE_HOME ?? join(homedir(), ".cache"), "adria", "psychoscript.git")

function run(command, args, options = {}) {
  execFileSync(command, args, {stdio: "inherit", ...options})
}

function read(path) {
  return readFileSync(join(root, path), "utf8").replaceAll(/\r\n?/g, "\n")
}

function workerSource() {
  let source = read("scripts/worker.blood.in")
  if (wasm) {
    const main = source.indexOf("pub fn serve(")
    const timeout = "spec.limits.timeout_ms = .Some(if rerender { 700 } else { 350 })"
    if (main === -1 || source.slice(0, main).split(timeout).length !== 2) {
      throw new Error("Check the WebAssembly worker entry point and step limit")
    }
    source = source.slice(0, main).replace(timeout, "spec.limits.max_steps = .Some(if rerender { 4000000 } else { 2000000 })")
    source += read("web/worker.txt")
  }
  for (const name of ["sdk", "normalize", "context"]) {
    let js = read(`scripts/${name}.js`)
    if (name === "sdk") js = embedSdk(js)
    // Escape Blood interpolation in the embedded JavaScript.
    const literal = JSON.stringify(js).replaceAll("$", () => "$$")
    source += `\npriv fn ${name}() -> str { ${literal} }\n`
  }
  if (!wasm) {
    source += authorData(root,read)
    const schema = buildSync({stdin:{contents:'export {Validator} from "@cfworker/json-schema"',resolveDir:root},
      bundle:true,format:"iife",globalName:"schema",target:"es2020",minify:true,write:false}).outputFiles[0].text
    // PsychoScript exposes well-known symbols only. The schema library uses
    // these two private keys on its own URL lookup, never on page objects.
    const validator = schema.replace(/Symbol\("(hasDynamicRef|retrievalAliases)"\)/g,'"@$1"')
    const protocol = validator + `\nconst builtin=${read("tools/learn.json")}\nconst template=${JSON.stringify(read("tools/page.js"))}\n` +
      ["config","oauth","transport","runtime"].map(name=>read(`tools/${name}.js`)).join("\n")
    source += `\npriv fn protocol() -> str { ${JSON.stringify(protocol).replaceAll("$", () => "$$")} }\n`
  }
  return source
}

mkdirSync(dirname(cache), {recursive: true})
if (!existsSync(cache)) run("git", ["init", "-q", "--bare", cache])
const git = ["-C", cache]
if (spawnSync("git", [...git, "cat-file", "-e", `${rev}^{commit}`], {stdio: "ignore"}).status !== 0) {
  run("git", [...git, "fetch", "-q", "--depth=1", "https://github.com/anomalyco/psychoscript.git", rev])
}

const tmp = mkdtempSync(join(tmpdir(), "adria-worker-"))
try {
  const archive = join(tmp, "source.tar")
  run("git", [...git, "archive", rev, "blood/psychoscript", "LICENSE", "-o", archive])
  run("tar", ["xf", archive, "-C", tmp])
  const cwd = join(tmp, "blood")
  if (windows) {
    // Use Git for Windows' Bash explicitly: bash.exe on PATH can launch WSL.
    const gitExec = execFileSync("git", ["--exec-path"], {encoding:"utf8"}).trim()
    const bash = join(gitExec, "../../../bin/bash.exe")
    run(bash, ["./psychoscript/deps.sh"], {cwd})
  } else {
    run("./psychoscript/deps.sh", [], {cwd})
  }
  writeFileSync(join(cwd, "workspace.blood"), 'Workspace { members: ["psychoscript","worker","pkg/*"] }\n')
  const worker = join(cwd, "worker")
  mkdirSync(worker)
  const entry = wasm
    ? 'ffi:.Some { value:Ffi { symbols:["run_page"],common:Link { ld_flags:["--export-memory"] } } },'
    : ''
  writeFileSync(join(worker, "package.blood"),
    `Package { name:"worker", ${entry} deps:[Dep { name:"psychoscript",caps:[] }], caps:[.Stdio,.Clock] }\n`)
  writeFileSync(join(worker, "main.blood"), workerSource())

  if (wasm) {
    const [,toolchain] = read("workspace.blood").match(/toolchain:\s*"([^"]+)"/)
    const env = {...process.env, BLOOD_TOOLCHAIN: toolchain}
    run("blood", ["load", "--stage-only", "."], {cwd, env})
    run("blood", ["build", "worker", "--emit", "cdylib", "--target", "wasm32-unknown-unknown",
      "-o", join(root, "docs/assets/live/worker.wasm")], {cwd, env})
  } else {
    const runtime = join(root, ".adria-build/runtime")
    rmSync(runtime, {recursive:true, force:true})
    for (const dir of ["worker","psychoscript","pkg/regex"]) {
      cpSync(join(cwd,dir),join(runtime,dir),{
        recursive:true, filter:path=>!path.endsWith("_tests.blood")
      })
    }
    // Upstream batches use workspace-relative paths and depend on verify for tests.
    writeFileSync(join(runtime,"pkg/regex/package.blood"),'Package { name:"regex", caps:[] }\n')
  }
} finally {
  rmSync(tmp, {recursive: true, force: true})
}
