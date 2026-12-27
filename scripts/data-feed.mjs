import {writeFile,rename,unlink,open,mkdtemp,rm} from "node:fs/promises"
import {constants} from "node:fs"
import {spawn} from "node:child_process"
import {once} from "node:events"
import {tmpdir} from "node:os"
import {join,resolve} from "node:path"
import {createInterface} from "node:readline/promises"
import {Writable} from "node:stream"
import {randomUUID} from "node:crypto"

// Publisher for a user-selected JSON endpoint. Never accepts a URL from a scene.
function tableView(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length>100) throw Error("Expected 1–100 records")
  if (rows.some(r=>!r || typeof r!=="object" || Array.isArray(r))) throw Error("Expected objects")
  const keys = Object.keys(rows[0])
  if (!keys.length || keys.length>8) throw Error("Expected 1–8 columns")
  function cell(value) {
    if (value!=null && typeof value==="object") throw Error("Use scalar columns")
    const text=String(value??"").replaceAll("{","｛").replaceAll("}","｝")
    if (Buffer.byteLength(text)>480) throw Error("Cell too long")
    return text
  }
  const table=[keys.map(cell),...rows.map(row=>keys.map(k=>cell(Object.hasOwn(row,k)?row[k]:"")))]
  return {column:[{input:"query",hint:"Filter records…"},{table,filter:"query",sort:"sort",page:"page",limit:8,bind:"chosen"}]}
}

export function toPatch(id,rows) {
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id)) throw Error("Invalid widget id")
  const detail=tableView(rows)
  const patch=JSON.stringify({update:id,preview:{column:[{size:"small",text:"LIVE RECORDS"},{size:"display",text:String(rows.length)}]},detail})
  if (Buffer.byteLength(patch)>524288) throw Error("Exceeded 512 KiB patch limit")
  return patch
}

async function readRows(stream) {
  const parts=[]
  let size=0
  for await (const chunk of stream) {
    size+=chunk.length
    if(size>256000) throw Error("Response too large")
    parts.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(parts).toString()) }
  catch { throw Error("Expected a JSON response") }
}

// A path or credential comes only from the launcher, never from a widget.
export async function query(url,{token,signal}={}) {
  const source=new URL(url)
  if(!["https:","http:"].includes(source.protocol) || source.username || source.password)
    throw Error("Use HTTP(S) without embedded credentials")
  if(token && source.protocol!=="https:") throw Error("A bearer token requires HTTPS")
  const timeout=AbortSignal.timeout(8000)
  const response=await fetch(source,{
    redirect:"error",signal:signal ? AbortSignal.any([signal,timeout]) : timeout,
    headers:token ? {Authorization:`Bearer ${token}`} : {}
  })
  if(!response.ok) throw Error(`HTTP ${response.status}`)
  if(!response.body) throw Error("Empty response")
  return readRows(response.body)
}

export async function readSelected(path) {
  const file=await open(path,constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat=await file.stat()
    if(!stat.isFile() || stat.size>256000) throw Error("Choose a regular JSON file up to 256,000 bytes")
    return await readRows(file.createReadStream({autoClose:false}))
  } finally { await file.close() }
}

async function replace(path,patch) {
  const tmp=path+"."+randomUUID()
  await writeFile(tmp,patch,{flag:"wx",mode:0o600})
  try { await rename(tmp,path) }
  finally { await unlink(tmp).catch(()=>{}) }
}

export async function publish(url,id,path,options) {
  await replace(path,toPatch(id,await query(url,options)))
}

async function credential(url) {
  const target=new URL(url)
  if(target.protocol!=="https:" || target.username || target.password) throw Error("Choose a trusted HTTPS endpoint")
  if(!process.stdin.isTTY || !process.stderr.isTTY) throw Error("Open an interactive terminal to enter a token")
  process.stderr.write(`Bearer token for ${target.origin} (hidden): `)
  const output=new Writable({write(chunk,encoding,done){done()}})
  const prompt=createInterface({input:process.stdin,output,terminal:true,historySize:0})
  const cancel=new AbortController()
  prompt.once("SIGINT",()=>cancel.abort())
  try {
    const value=await prompt.question("",{signal:cancel.signal})
    if(!value.trim()) throw Error("Missing token")
    return value
  } finally { prompt.close(); process.stderr.write("\n") }
}

export function recordScene(rows,error=false) {
  const detail=error ? {callout:"Could not load records. Check the terminal.",tone:"error"} :
    rows===undefined ? {column:[{text:"Loading records…"}, {skeleton:true}]} :
    Array.isArray(rows) && !rows.length ? {text:"No records"} : tableView(rows)
  const scene=JSON.stringify({title:"Records",widgets:[{
    id:"records",title:"Records",position:[0,0,0],preview:{text:error ? "Load failed" : rows ? `${rows.length} records` : "Loading…"},
    detail,state:{query:"",sort:0,page:0,chosen:0}
  }]})
  if(Buffer.byteLength(scene)>524288) throw Error("Exceeded 512 KiB scene limit")
  return scene
}

async function browse(source,{file=false,auth=false}={}) {
  if(file && auth) throw Error("Local files do not use credentials")
  const token=auth ? await credential(source) : undefined
  const dir=await mkdtemp(join(tmpdir(),"adria-query-"))
  const path=join(dir,"records.json")
  const controller=new AbortController()
  try {
    await replace(path,recordScene())
    const child=spawn(resolve(process.platform==="win32"?"adria.exe":"adria"),["--watch",path],{stdio:"inherit"})
    await once(child,"spawn")
    const exit=once(child,"exit").finally(()=>controller.abort())
    try {
      const rows=file ? await readSelected(source) : await query(source,{token,signal:controller.signal})
      await replace(path,recordScene(rows))
    } catch(error) {
      if(!controller.signal.aborted) {
        console.error(error.message)
        await replace(path,recordScene(undefined,true))
      }
    }
    const [code]=await exit
    process.exitCode=code??0
  } finally { await rm(dir,{recursive:true,force:true}) }
}

if(import.meta.main) {
  const args=process.argv.slice(2)
  if(args[0]==="browse") {
    const [,source,option]=args
    if(!source || args.length>3 || option && !["--file","--token"].includes(option))
      throw Error("Usage: node scripts/data-feed.mjs browse URL [--token] | browse PATH --file")
    await browse(source,{file:option==="--file",auth:option==="--token"})
  } else {
    const [url,id,path,interval]=args
    if (!path || (interval && (!Number.isFinite(+interval) || +interval<5))) throw Error("Usage: node scripts/data-feed.mjs URL WIDGET OUTPUT [SECONDS>=5]")
    do {
      try { await publish(url,id,path) }
      catch(error) { if(!interval) throw error; console.error(error.message) }
      if(interval) await new Promise(done=>setTimeout(done,+interval*1000))
    } while(interval)
  }
}
