import {writeFile,rename,unlink} from "node:fs/promises"
import {randomUUID} from "node:crypto"

// Publisher for a user-selected JSON endpoint. Never accepts a URL from a scene.
export function toPatch(id,rows) {
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id)) throw Error("Invalid widget id")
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
  const patch=JSON.stringify({update:id,preview:{column:[{size:"small",text:"LIVE RECORDS"},{size:"display",text:String(rows.length)}]},
    detail:{column:[{input:"query",hint:"Filter records…"},{table,filter:"query",sort:"sort",page:"page",limit:8,bind:"chosen"}]}})
  if (Buffer.byteLength(patch)>524288) throw Error("Exceeded 512 KiB patch limit")
  return patch
}

export async function publish(url,id,path) {
  const source = new URL(url)
  if (!["https:","http:"].includes(source.protocol)) throw Error("Use HTTP(S)")
  const response=await fetch(source,{redirect:"error",signal:AbortSignal.timeout(8000)})
  if (!response.ok) throw Error(`HTTP ${response.status}`)
  const parts=[]
  let size=0
  for await (const chunk of response.body) {
    size+=chunk.length
    if(size>256000) throw Error("Response too large")
    parts.push(chunk)
  }
  const patch=toPatch(id,JSON.parse(Buffer.concat(parts).toString()))
  const tmp=path+"."+randomUUID()
  await writeFile(tmp,patch,{flag:"wx",mode:0o600})
  try { await rename(tmp,path) }
  finally { await unlink(tmp).catch(()=>{}) }
}

if(import.meta.main) {
  const [url,id,path,interval]=process.argv.slice(2)
  if (!path || (interval && (!Number.isFinite(+interval) || +interval<5))) throw Error("Usage: node scripts/data-feed.mjs URL WIDGET OUTPUT [SECONDS>=5]")
  do {
    try { await publish(url,id,path) }
    catch(error) { if(!interval) throw error; console.error(error.message) }
    if(interval) await new Promise(done=>setTimeout(done,+interval*1000))
  } while(interval)
}
