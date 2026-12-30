// Scripted ACP agent. Only the MCP server supplied by Genesis can touch the page.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
import {createInterface} from 'node:readline'

const source=`export default function Notes({ui,state,db}){
  const notes=db.table("notes")
  return ui.column(ui.input("draft").label("Note"),
    ui.button("Sample").key("sample").onClick(()=>{state.draft="Example"}),
    ui.button("Save").key("save").onClick(()=>{notes.insert({body:state.draft})}),
    ui.text("Notes: "+notes.count()))
}
export const defaults = {"draft":""}`
const files=[{path:'migrations/2026_12_30_000001_notes.js',content:`export default function CreateNotes({schema}){
  schema.create("notes",t=>{t.id();t.string("body")})
}`}]

async function verify({command,args},prompt){
  const child=spawn(command,args,{stdio:['pipe','pipe','inherit']})
  const output=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  const send=message=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
  const calls=[]
  let seq=0
  async function request(method,params){
    const id=++seq
    send({id,method,params})
    const {value}=await output.next()
    if(!value) throw Error('MCP closed during '+method)
    const reply=JSON.parse(value)
    assert.equal(reply.id,id)
    if(reply.error) throw Error(reply.error.message)
    return reply.result
  }
  async function call(name,input={}){
    const reply=await request('tools/call',{name,arguments:input})
    const error=reply.isError?reply.content[0].text:undefined
    const result=reply.structuredContent
    calls.push({name,input,error,completed:result?.completed,state:result?.widget?.state})
    if(error) throw Error(error)
    return result
  }
  try{
    await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'Verification',version:'1'}})
    send({method:'notifications/initialized'})
    const {skill}=await call('get_guide')
    for(const term of ['test_workflow','expectState','expectCounts','rerun']) assert.ok(skill.includes(term),term)
    const canvas=await call('get_canvas')
    await call('validate_app',{source,files})
    const {id,revision}=await call('create_app',{revision:canvas.revision,source,files})
    const steps=[
      {action:'onClick:sample',expectState:{draft:'Example'},expectCounts:{notes:0}},
      {action:'onClick:save',expectText:'Notes: 1',expectState:{draft:''},expectCounts:{notes:1}}
    ]
    const run=()=>call('test_workflow',{id,steps})
    await assert.rejects(run(),/step 2.*binding mismatch for draft/i)

    // Reproduce Save with the draft from step one before editing its callback.
    const {widget}=await call('simulate_action',{id,action:steps[1].action,state:steps[0].expectState})
    assert.equal(widget.state.draft,'Example')
    const old='notes.insert({body:state.draft})'
    await call('edit_file',{id,revision,path:'index.js',old,replacement:old+';state.draft=""'})
    const result=await run()
    assert.equal(result.completed,steps.length)
    await call('render_app',{id})
    await writeFile(process.argv[2],JSON.stringify({prompt,calls}))
    return `Step 2 failed: Save left the draft populated. Fixed Save to clear it. Passed ${result.completed}/${steps.length} steps on rerun: Sample filled the draft, Save inserted one note and cleared the draft. Unverified: persistence after restart and visual layout.`
  }finally{
    child.stdin.end()
    child.kill()
  }
}

const sessionId='verification'
let server
for await(const line of createInterface({input:process.stdin})){
  const {id,method,params}=JSON.parse(line)
  if(id==null) continue
  const send=data=>console.log(JSON.stringify({jsonrpc:'2.0',...data}))
  try{
    if(method==='initialize') send({id,result:{protocolVersion:1,agentCapabilities:{}}})
    else if(method==='session/new'){
      server=params.mcpServers.find(s=>s.name==='adria')
      send({id,result:{sessionId}})
    }else if(method==='session/prompt'){
      const text=await verify(server,params.prompt)
      const update={sessionUpdate:'agent_message_chunk',content:{type:'text',text}}
      send({method:'session/update',params:{sessionId,update}})
      send({id,result:{stopReason:'end_turn'}})
    }else send({id,error:{code:-32601,message:method}})
  }catch(error){
    send({id,error:{code:-32603,message:error.message}})
  }
}
