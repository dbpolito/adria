import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {connections} from './connections.mjs'
import {app} from './native.mjs'
import {connectedPages} from './tool-worker.mjs'

function page(program,tools){
  const run=connectedPages({catalog:()=>tools},app)
  return options=>run({id:'sample',action:'mount',widgets:[{id:'sample',program,state:{}}],...options})
}

test('queries compose async tools, discover paths and refresh explicitly',async()=>{
  const calls=[]
  const run=page(`export default function Sample({ui,tools,query,search}) {
    const rows=query("records",async()=>{
      const [a,b]=await Promise.all([tools.demo["get-row"]({n:1}),tools.demo["get-row"]({n:2})])
      return [a,b]
    })
    return ui.column(ui.text(search({namespace:"demo"}).items[0]?.path??""),
      ui.button("Refresh").key("refresh").onClick(()=>rows.refresh()),
      ui.resourceTable(rows,[ui.tableColumn("name")]))
  }`,[{path:'demo.get-row',kind:'read',call:async({n})=>{
    calls.push(n)
    return {name:'Row '+n}
  }}])
  assert.match(await run({defer:true}),/^~.*skeleton/)
  assert.deepEqual(calls,[])
  const result=await run({wait:true})
  assert.match(result,/Row 1.*Row 2/)
  assert.equal(JSON.parse(result).patches[0].detail.column[0].text,'tools.demo["get-row"]')
  await run({})
  assert.deepEqual(calls,[1,2])
  assert.match(await run({action:'onClick:refresh'}),/^~/)
  await run({wait:true})
  assert.deepEqual(calls,[1,2,1,2])
})

test('confirmed actions resume once across database replay; loaders cannot write',async()=>{
  let count=0
  const tools=[{path:'demo.send',kind:'write',call:async()=>++count}]
  const run=page(`export default function Sample({ui,tools,state,db}) {
// @adria-page migrations/20261010000000_records auto
function Up(){}
// @adria-main
    return ui.button("Send").key("send").confirm("Send?").onClick(async()=>{
      state.sent=await tools.demo.send({})
      db.table("records").get()
    })
  }`,tools)
  const catalog={query:{op:'catalog'},value:{runs:[{filename:'20261010000000_records.js'}],
    tables:[{name:'records',definition:'{"id":{"type":"integer"}}'}]}}
  const click={action:'onClick:send',answers:[catalog]}
  await assert.rejects(run(click),/confirmed/)
  assert.equal(count,0)
  click.confirmed=true
  assert.match(await run({...click,answers:[]}),/^@.*catalog/)
  const reply=await run(click)
  assert.match(reply,/^@/)
  assert.match(await run({...click,answers:[catalog,{query:JSON.parse(reply.slice(1)),value:[]}]}),/"sent":1/)
  const load=page(`export default function Sample({ui,tools,query}) {
    return ui.resourceTable(query("send",()=>tools.demo.send({})),[])
  }`,tools)
  assert.match(await load({wait:true}),/confirmed/)
  assert.equal(count,1)
})

test('desktop compiles a page through a real stdio MCP transport',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-mcp-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await writeFile(join(dir,'server.mjs'),`
    import {createInterface} from 'node:readline'
    for await(const line of createInterface({input:process.stdin})){
      const {id,method,params}=JSON.parse(line)
      if(id==null) continue
      const result=method==='initialize'?{protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'test',version:'1'}}:
        method==='tools/list'?{tools:[{name:'list',inputSchema:{type:'object'}}]}:
        {content:[{type:'text',text:'[{"name":"Ada"}]'}]}
      console.log(JSON.stringify({jsonrpc:'2.0',id,result}))
    }`)
  await writeFile(join(dir,'config.json'),JSON.stringify({
    mcp:{servers:{demo:{type:'local',command:[process.execPath,'server.mjs']}}},
    apps:{sample:{read:['demo.list']}}
  }))
  await writeFile(join(dir,'sample.js'),`export default function Sample({ui,query,tools}) {
    return ui.resourceTable(query("rows",()=>tools.demo.list({})),[ui.tableColumn("name")])
  }`)
  const board=execFileSync(app,['--tools','config.json','--compile-page','sample.js'],{cwd:dir,encoding:'utf8',timeout:10000})
  assert.equal(JSON.parse(board).widgets[0].detail.table[1][0],'Ada')
})

test('REST grants validate arguments, keep headers private and report failures',async t=>{
  const requests=[]
  const server=createServer((req,res)=>{
    requests.push([req.url,req.headers.authorization])
    res.end('{"title":"Invoice"}')
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const dir=await mkdtemp(join(tmpdir(),'adria-rest-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,'config.json')
  const url=`http://127.0.0.1:${server.address().port}/orders`
  await writeFile(file,JSON.stringify({
    api:{store:{get:{url,description:'Lookup invoice',headers:{Authorization:'private-value'},
      inputSchema:{type:'object',properties:{id:{type:'integer'}},required:['id']}},
      secret:{url}}},
    apps:{sample:{read:['store.get']}}
  }))
  const host=connections(file)
  t.after(()=>host.close())
  const run=connectedPages(host,app)
  const discover={id:'sample',action:'mount',widgets:[{id:'sample',state:{},
    program:`export default function Sample({ui,search}) {
      return ui.text(search("invoice").items[0]?.path??"Loading")
    }`}]}
  assert.match(await run({...discover,defer:true}),/^~.*Loading/)
  assert.match(await run(discover),/tools.store.get/)
  const render=(id,options={})=>run({id:'sample',action:'mount',widgets:[{id:'sample',state:{id},
    program:`export default function Sample({ui,query,tools,state}) {
      const row=query("order-"+state.id,()=>tools.store.get({id:state.id}))
      return ui.text(row.error??row.data?.title??"Loading")
    }`}],...options})
  assert.doesNotMatch(await render(1,{catalog:true}),/private-value|secret/)
  assert.match(await render('bad',{wait:true}),/Invalid arguments/)
  assert.match(await render(1),/^~.*Loading/)
  assert.match(await render(1,{wait:true}),/Invoice/)
  assert.deepEqual(requests,[['/orders?id=1','private-value']])
})
