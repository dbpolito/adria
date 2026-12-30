// Deterministic ACP provider. Author only via the MCP server Genesis supplied.
import {spawn} from 'node:child_process'
import {appendFile,readFile} from 'node:fs/promises'
import {createInterface} from 'node:readline'

async function generate({command,args}){
  const child=spawn(command,args,{stdio:['pipe','pipe','inherit']})
  const output=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  const send=message=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
  let seq=0
  async function request(method,params){
    const id=++seq
    send({id,method,params})
    const {value}=await output.next()
    if(!value) throw Error('Adria MCP closed during '+method)
    const reply=JSON.parse(value)
    if(reply.error || reply.id!==id) throw Error(JSON.stringify(reply))
    return reply.result
  }
  async function call(name,params={}){
    const reply=await request('tools/call',{name,arguments:params})
    if(reply.isError) throw Error(reply.content[0].text)
    return reply.structuredContent
  }
  try{
    await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'Kool',version:'1'}})
    send({method:'notifications/initialized'})
    const {revision}=await call('get_canvas')
    const source=await readFile(new URL('costs.js',import.meta.url),'utf8')
    await call('validate_app',{source})
    const {id}=await call('create_app',{revision,source})
    await call('describe_tool',{id,path:'kool.project_costs'})
  }finally{
    child.stdin.end()
    child.kill()
  }
}

const sessionId='kool'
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
      await appendFile(process.argv[2],JSON.stringify(params.prompt)+'\n')
      await generate(server)
      const update={sessionUpdate:'agent_message_chunk',content:{type:'text',text:'Created the project cost dashboard.'}}
      send({method:'session/update',params:{sessionId,update}})
      send({id,result:{stopReason:'end_turn'}})
    }else send({id,error:{code:-32601,message:method}})
  }catch(error){
    send({id,error:{code:-32603,message:error.message}})
  }
}
