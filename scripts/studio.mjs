// Keep compilation and execution in Adria. The launcher only assembles source.
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {basename,dirname,resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,writeFileSync,rmSync,renameSync,watchFile,unwatchFile} from 'node:fs'
import {transformSync} from 'esbuild'

const adria=resolve(process.platform==='win32'?'adria.exe':'adria')
const usage='npm run studio -- new Page.js | component Card.js | migration APP_DIR TABLE | dev Page.js [Card.js ...] | build Output.js Page.js [Card.js ...] | workspace DIR [Page.js ...]'
const sidecars=['.state.json','.schema.json']
const stem=file=>file.slice(0,-3)
const create=(file,body)=>writeFileSync(file,body,{flag:'wx',mode:0o600})
export function migration(app,table) {
  if(!table || !/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(table) || table.length>40 || ['rowid','oid'].includes(table))
    throw Error('Use a lowercase table name such as notes or order_items')
  if(!lstatSync(app).isDirectory()) throw Error('Expected an application directory')
  const dir=join(app,'migrations')
  if(!existsSync(dir)) mkdirSync(dir,{mode:0o700})
  if(!lstatSync(dir).isDirectory()) throw Error('Expected a migrations directory')
  const stamp=new Date().toISOString().slice(0,19).replace(/[-T]/g,'_').replaceAll(':','')
  const path=join(dir,`${stamp}_create_${table}.js`)
  create(path,`export default function Up({ schema }) {
  schema.create("${table}", table => {
    table.id()
  })
}
`)
  return path
}
function check(file) {
  if(!file?.endsWith('.js')) throw Error(usage)
}
export function scaffold(file,component=false) {
  check(file)
  const name=basename(file,'.js')
  if(!/^[A-Z][a-zA-Z0-9_]{0,39}$/.test(name)) throw Error('Use a name such as Contacts.js')
  const state=stem(file)+'.state.json'
  if(component) return create(file,`function ${name}({ title }, { ui, literal }) {
  return ui.card(ui.text(literal(title)).size("title")).pad(16)
}
`)
  if(existsSync(state)) throw Error(`${state} already exists`)
  create(file,`export default function ${name}({ ui, state }) {
  return ui.column(
    ui.text("${name}").size("title"),
    ui.text("Count: {count}"),
    ui.button("Add").icon("plus").key("add").onClick(() => state.count++)
  )
}
`)
  create(state,'{\n  "count": 0\n}\n')
}
function source(file) {
  check(file)
  const text=readFileSync(file,'utf8').trim()
  // Diagnostic only. Never execute the file in Node.
  transformSync(text,{sourcefile:file,logLevel:'silent'})
  return text
}
function migrationDirs(page) {
  const roots=basename(page)==='index.js'?[dirname(page)]:[dirname(page),stem(page)]
  return roots.flatMap(root=>['migrations','seeders'].map(folder=>join(root,folder)))
}
export function assemble(page,components) {
  const entry=source(page)
  const linked=entry.startsWith('import ') || migrationDirs(page).some(existsSync)
  const script=linked ? JSON.parse(compile([page])).widgets[0].program : entry
  if(!components.length) return script
  const header=script.match(/^export default function\s+\w+\s*\([^)]*\)\s*\{/)
  if(!header) throw Error(`${page}: expected export default function Page({ ui, state }) { ... }`)
  const names=new Set()
  const helpers=components.map(file=>{
    const code=source(file)
    const name=code.match(/^function\s+([A-Z]\w*)\s*\(/)?.[1]
    if(!name || names.has(name)) throw Error(`${file}: expected a unique named function, e.g. function Card(props, context)`)
    names.add(name)
    return `const ${name} = ui.component(${code})`
  })
  return [header[0],...helpers,script.slice(header[0].length)].join('\n')
}
export function compile(files) {
  if(!files.length) throw Error(usage)
  files.forEach(check)
  const result=spawnSync(adria,['--compile-page',...files],{encoding:'utf8',timeout:20000})
  if(result.error) throw result.error
  if(result.status!==0) throw Error(result.stderr.trim() || 'Adria rejected the page')
  return result.stdout
}
export function bundle(dir,page,components) {
  const file=join(dir,'Page.js')
  const script=assemble(page,components)
  writeFileSync(file,script)
  const companions={}
  for(const ext of sidecars) {
    const input=stem(page)+ext,output=stem(file)+ext
    if(!existsSync(input)) { rmSync(output,{force:true}); continue }
    const text=readFileSync(input,'utf8')
    try { JSON.parse(text) } catch(error) { throw Error(`${input}: ${error.message}`) }
    companions[ext]=text
    writeFileSync(output,text)
  }
  try { return {script,companions,scene:compile([file])} }
  catch(error) { throw Error(error.message.replaceAll(file,page)) }
}
export function watchPage(dir,file,components,notify) {
  const scene=join(dir,'live.json')
  function refresh() {
    writeFileSync(scene+'.next',bundle(dir,file,components).scene)
    renameSync(scene+'.next',scene)
  }
  const pages=()=>Array.from(readFileSync(file,'utf8').matchAll(/^import (\w+) from "\.\/(pages|migrations|seeders)\/\1\.js"/gm),
    ([,name,dir])=>join(dirname(file),dir,name+'.js'))
  const paths=new Set([file,...components,...sidecars.map(ext=>stem(file)+ext)])
  function watchImports() {
    const files=pages()
    for(const folder of migrationDirs(file)) {
      files.push(folder)
      if(existsSync(folder)) for(const name of readdirSync(folder)) {
        if(name.endsWith('.js')) files.push(join(folder,name))
      }
    }
    for(const page of files) if(!paths.has(page)) {
      paths.add(page)
      watchFile(page,{interval:200},changed)
    }
  }
  let timer
  function changed() {
    clearTimeout(timer)
    timer=setTimeout(()=>{
      try { watchImports(); refresh() } catch(error) { notify(error); return }
      notify()
    },100)
  }
  refresh()
  for(const path of paths) watchFile(path,{interval:200},changed)
  watchImports()
  return {scene,close(){
    clearTimeout(timer)
    for(const path of paths) unwatchFile(path,changed)
  }}
}

async function main([command,file,...args]) {
  if(!file) throw Error(usage)
  if(command==='new' || command==='component') return scaffold(file,command==='component')
  if(command==='migration' && args.length===1) return console.log(migration(file,args[0]))
  if(command==='workspace') {
    args.forEach(check)
    const result=spawnSync(adria,['--init-workspace',file,...args],{encoding:'utf8',timeout:20000})
    if(result.error) throw result.error
    if(result.status!==0) throw Error(result.stderr.trim() || 'Could not initialize workspace')
    return
  }
  if(!['build','dev'].includes(command)) throw Error(usage)
  const dir=mkdtempSync(join(tmpdir(),'adria-studio-'))
  try {
    if(command==='build') {
      check(file)
      const {script,companions}=bundle(dir,args[0],args.slice(1))
      for(const ext of sidecars) if(existsSync(stem(file)+ext)) throw Error(`Refusing to overwrite ${stem(file)+ext}`)
      create(file,script)
      for(const [ext,text] of Object.entries(companions)) create(stem(file)+ext,text)
      return
    }
    const live=watchPage(dir,file,args,error=>{
      if(error) console.error(error.message)
      else console.log(`Compiled ${file}`)
    })
    const child=spawn(adria,['--scripts','--watch',live.scene],{stdio:'inherit'})
    const stop=()=>child.kill()
    process.once('SIGINT',stop)
    process.once('SIGTERM',stop)
    try { const [code]=await once(child,'exit'); process.exitCode=code??0 }
    finally {
      live.close()
      process.off('SIGINT',stop)
      process.off('SIGTERM',stop)
    }
  } finally { rmSync(dir,{recursive:true,force:true}) }
}
if(import.meta.main) main(process.argv.slice(2)).catch(error=>{
  console.error(error.message)
  process.exitCode=1
})
