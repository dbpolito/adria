import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createInterface} from 'node:readline'
import test from 'node:test'
import {previewDatabase} from '../docs/assets/live/programs.js'
import {app} from './native.mjs'

test('preview without a database host rejects reads and keeps its operation log',()=>{
  const changes=[{op:'insert',table:'notes',values:{title:'Saved'}}]
  const db=previewDatabase(undefined,structuredClone(changes))
  assert.throws(()=>db.read({op:'select',table:'notes'}),/Database host unavailable/)
  assert.deepEqual(db.snapshot(),changes)
})

async function fixture(t,token='host-only-token'){
  const requests=[]
  const server=createServer((req,res)=>{
    requests.push([req.method,req.url,req.headers.authorization])
    req.resume()
    if(req.url==='/redirect') res.writeHead(307,{Location:'/other'})
    res.end('{"receipt":"sent"}')
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())

  const dir=await mkdtemp(join(tmpdir(),'adria-capabilities-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,'tools.json')
  const endpoint=path=>({
    url:`http://127.0.0.1:${server.address().port}/${path}`,method:'POST',
    headers:{Authorization:'Bearer {env:FIXTURE_TOKEN}'}
  })
  await writeFile(file,JSON.stringify({
    api:{demo:{send:endpoint('send'),redirect:endpoint('redirect'),hidden:endpoint('hidden')}},
    apps:{writer:{write:['demo.send','demo.redirect']},reader:{read:['demo.send']}}
  }))
  const child=spawn(app,['--worker',file],{
    env:{...process.env,FIXTURE_TOKEN:token},stdio:['pipe','pipe','inherit']
  })
  t.after(()=>child.stdin.end())
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  async function click(expression,{id='writer',confirmed=true,background=false}={}){
    const program=`export default function Probe({ui,state,tools,search}){
      return ui.button("Run").key("run").onClick(async()=>{
        state.result=await ${expression}
      })
    }`
    const request={id,confirmed,background,action:'onClick:run',widgets:[{id,program,state:{}}]}
    child.stdin.write(JSON.stringify(request)+'\n')
    const {value}=await lines.next()
    assert.ok(value,'tools worker stopped')
    assert.doesNotMatch(value,/host-only-token|env:FIXTURE_TOKEN|127\.0\.0\.1/)
    return value
  }
  return {click,requests}
}

test('a missing credential stops a granted and confirmed write before transport',async t=>{
  const {click,requests}=await fixture(t,'')
  assert.match(await click('tools.demo.send({})'),/^!.*Missing environment variable FIXTURE_TOKEN/)
  assert.deepEqual(requests,[])
})

test('confirmation cannot override app grants, read-only access or background restrictions',async t=>{
  const {click,requests}=await fixture(t)
  const send='tools.demo.send({})'
  assert.match(await click(send,{id:'other'}),/^!.*no tool grants/)
  assert.match(await click(send,{id:'reader'}),/^!.*needs a write grant/)
  assert.match(await click(send,{background:true}),/^!.*Background jobs are read-only/)
  assert.match(await click(send,{confirmed:false}),/^!.*Writes require a confirmed/)
  assert.match(await click('invokeTool("demo.hidden",{})'),/^!.*not granted/)
  assert.deepEqual(requests,[])
})

test('only the host resolves REST credentials and sends them to the configured resource',async t=>{
  const {click,requests}=await fixture(t)
  const state=reply=>JSON.parse(reply).patches[0].state.result
  const catalog=state(await click('search("demo")'))
  assert.deepEqual(catalog.items.map(item=>item.path),['tools.demo.send','tools.demo.redirect'])
  assert.match(await click('invokeTool("env","FIXTURE_TOKEN")'),/^!.*not granted/)
  assert.deepEqual(requests,[])
  assert.deepEqual(state(await click('tools.demo.send({})')),{receipt:'sent'})
  assert.match(await click('tools.demo.redirect({})'),/^!.*HTTP 307/)
  assert.deepEqual(requests,[
    ['POST','/send','Bearer host-only-token'],
    ['POST','/redirect','Bearer host-only-token']
  ])
})
