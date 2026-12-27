import {test} from "node:test"
import assert from "node:assert/strict"
import {publish,toPatch,query,readSelected,recordScene} from "./data-feed.mjs"
import {spawnSync} from "node:child_process"
import {createServer} from "node:http"
import {once} from "node:events"
import {mkdtemp,readFile,rm,writeFile} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join,resolve} from "node:path"

test("record imports enforce file bounds and reject credentials over HTTP",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"adria-query-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,"rows.json")
  await writeFile(file,'[{"id":"row1"}]')
  assert.deepEqual(await readSelected(file),[{id:"row1"}])
  await writeFile(file," ".repeat(256001))
  await assert.rejects(readSelected(file),/256,000/)
  await assert.rejects(query("http://localhost/",{token:"test"}),/HTTPS/)
  await assert.rejects(query("https://user:pass@example.org/"),/embedded/)
  await assert.rejects(query("file:///etc/hosts"),/HTTP/)
})

test("loading, empty, loaded and failure scenes pass the native parser",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"adria-scenes-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,"records.json")
  for(const scene of [recordScene(),recordScene([]),recordScene([{name:"{query}"}]),recordScene(undefined,true)]) {
    await writeFile(file,scene)
    const result=spawnSync(resolve(process.platform==="win32"?"adria.exe":"adria"),["--validate",file],{encoding:"utf8"})
    assert.equal(result.status,0,result.stderr)
  }
})

test("HTTP producer publishes literal table cells and retains last file on invalid data",async()=>{
  const folder=await mkdtemp(join(tmpdir(),"adria-"))
  const file=join(folder,"data.json")
  const server=createServer((req,res)=>res.end(req.url==="/"?'[{"name":"{query}","amount":200}]':'not json'))
  server.listen(0,"127.0.0.1")
  await once(server,"listening")
  try {
    const url=`http://127.0.0.1:${server.address().port}/`
    await publish(url,"incidents",file)
    const before=await readFile(file,"utf8")
    assert.deepEqual(JSON.parse(before).detail.column[1].table[1],["｛query｝","200"])
    await assert.rejects(publish(url+"bad","incidents",file))
    assert.equal(await readFile(file,"utf8"),before)
    assert.throws(()=>toPatch("incidents",[{a:{}}]))
  } finally {
    server.close()
    await rm(folder,{recursive:true,force:true})
  }
})
