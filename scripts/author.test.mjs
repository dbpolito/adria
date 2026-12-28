import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {app} from './native.mjs'

async function workspace(t){
  const dir=await mkdtemp(join(tmpdir(),'adria-author-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const root=join(dir,'Test.workspace')
  execFileSync(app,['--init-workspace',root])
  return root
}

async function client(t,root,...flags){
  const child=spawn(app,['--mcp','--workspace',root,...flags],{env:{...process.env,PATH:'',HOME:root,USERPROFILE:root}})
  const output=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  let seq=0,stderr=''
  child.stderr.on('data',chunk=>stderr+=chunk)
  t.after(()=>child.kill())
  const send=(message)=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
  async function request(method,params){
    const id=++seq
    send({id,method,params})
    const {value}=await output.next()
    assert.ok(value,stderr||'server exited')
    const reply=JSON.parse(value)
    assert.equal(reply.id,id)
    assert.ok(!reply.error,JSON.stringify(reply.error))
    return reply.result
  }
  const info=await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}})
  assert.equal(info.serverInfo.name,'adria')
  send({method:'notifications/initialized'})
  const {tools}=await request('tools/list',{})
  const call=async(name,args={})=>{
    const reply=await request('tools/call',{name,arguments:args})
    if(reply.isError) throw Error(reply.content[0].text)
    assert.deepEqual(reply.structuredContent,JSON.parse(reply.content[0].text))
    return reply.structuredContent
  }
  return {call,tools,request}
}

test('desktop agent cannot discover or invoke deletion',{timeout:30000},async t=>{
  const root=await workspace(t)
  const {call,tools}=await client(t,root,'--agent')
  assert.ok(tools.some(x=>x.name==='create_app'))
  assert.ok(!tools.some(x=>x.name==='delete_app'))
  const {id,revision}=await call('create_app',{revision:1,source:"export default function Hello({ui}) {return ui.text('Hello')}"})
  await assert.rejects(call('delete_app',{id,revision,confirm:true}))
  assert.equal((await call('get_canvas')).revision,revision)
})

test('native authoring MCP: workspace, linked files, state, layout, conflict and rollback',{timeout:30000},async t=>{
  const root=await workspace(t)
  const {call,tools}=await client(t,root)
  assert.ok(tools.some(x=>x.name==='delete_app' && x.annotations.destructiveHint))
  const {revision}=await call('get_canvas')
  const source=`import Stats from "./pages/Stats.js"
export default function Sales({ui,state}) {
  return ui.page().title("Sales").detail(Stats({ui,state}))
}
export const defaults = {"n":4}`
  const files=[{path:'pages/Stats.js',content:`export default function Stats({ui,state}) { return ui.text("Total: "+state.n) }`}]
  const draft=await call('validate_app',{source,files})
  assert.equal(draft.widget.detail.text,'Total: 4')
  assert.deepEqual((await call('get_canvas')).canvas.widgets,[])
  const save=await call('create_app',{revision,source,files,position:[22,33,0.4]})
  assert.equal(save.id,'sales')
  const id=save.id
  await assert.rejects(call('update_state',{id,revision,state:{n:9}}),/revision/)
  const next=await call('update_state',{id,revision:save.revision,state:{n:9}})
  const edit={id,revision:next.revision,path:'pages/Stats.js',old:'Total:',replacement:'Items:'}
  await assert.rejects(call('edit_file',{...edit,path:'../index.js'}))
  await assert.rejects(call('update_app',{id,revision:next.revision,source:'export default function Broken({ui}) { return ui.missing() }'}))
  const saved=await call('edit_file',edit)
  assert.match((await call('get_app',{id})).files[0].content,/Items:/)
  assert.equal((await call('render_app',{id})).widget.detail.text,'Items: 9')
  const layout=await call('update_canvas',{revision:saved.revision,title:'Work',widgets:[{id,dimensions:[300,200]}]})
  const copy=await call('duplicate_app',{id,revision:layout.revision,name:'Second'})
  assert.equal((await call('get_state',{id:'second'})).state.n,4)
  const board=JSON.parse(execFileSync(app,['--compile-workspace',root]))
  assert.equal(board.title,'Work')
  assert.deepEqual(board.widgets[0].dimensions,[300,200])
  assert.equal(board.widgets[0].position[0],22)
  assert.equal(board.widgets[0].detail.text,'Items: 9')
  await assert.rejects(call('delete_app',{id,revision:copy.revision,confirm:false}))
  const removed=await call('delete_app',{id,revision:copy.revision,confirm:true})
  assert.equal((await call('get_canvas')).canvas.widgets.length,1)
  assert.match(await readFile(join(root,'apps/sales/index.js'),'utf8'),/Sales/)
  const widget={id:'tile',title:'Hello',position:[0,0,0.5],preview:{text:'Hi'},detail:{text:'Hi'}}
  const added=await call('add_widget',{widget,revision:removed.revision})
  await call('update_widget',{revision:added.revision,id:'tile',patch:{title:'World'}})
  assert.equal((await call('get_canvas')).canvas.widgets.at(-1).title,'World')
})

test('native authoring MCP: guide, components, migrations, read-only mode and scoped discovery',{timeout:30000},async t=>{
  const root=await workspace(t)
  const {call,request}=await client(t,root)
  const {resources}=await request('resources/list',{})
  assert.equal(resources[0].uri,'adria://authoring/skill')
  const {contents}=await request('resources/read',{uri:resources[0].uri})
  assert.match(contents[0].text,/validate_app/)
  const {revision}=await call('get_canvas')
  assert.match((await call('get_guide')).skill,/validate_app/)
  assert.match((await call('get_guide',{topic:'Application tables'})).text,/schema/)
  assert.ok((await call('search_components')).names.length>=113)
  assert.match((await call('describe_component',{name:'table'})).source,/table/)
  assert.ok((await call('list_examples')).names.includes('crm'))
  const crm=await call('get_example',{name:'crm'})
  const {id}=await call('create_app',{revision,...crm})
  const schema=await call('database_schema',{id})
  assert.ok(schema.runs.length && schema.tables.length)
  const file=join(root,'config.json')
  await writeFile(file,JSON.stringify({apps:{crm:{read:['api.test']}},api:{api:{test:{
    url:'https://example.org',headers:{Authorization:'SECRET'},inputSchema:{type:'object',properties:{q:{type:'string'}}}}}}}))
  const ro=await client(t,root,'--read-only','--tools',file)
  assert.ok(ro.tools.every(tool=>tool.annotations.readOnlyHint))
  assert.deepEqual((await ro.call('list_connections')).tools,[])
  const list=await ro.call('list_connections',{id})
  assert.equal(list.tools[0].path,'api.test')
  const detail=await ro.call('describe_tool',{id,path:'api.test'})
  assert.equal(detail.tool.input.properties.q.type,'string')
  assert.doesNotMatch(JSON.stringify({detail,list}),/SECRET/)
  await assert.rejects(ro.call('describe_tool',{path:'api.test'}))
})
