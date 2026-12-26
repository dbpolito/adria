import {test} from "node:test"
import assert from "node:assert/strict"
import {publish,toPatch} from "./data-feed.mjs"
import {createServer} from "node:http"
import {once} from "node:events"
import {mkdtemp,readFile,rm} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"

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
