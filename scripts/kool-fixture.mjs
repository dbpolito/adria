import {execFileSync,spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createInterface} from 'node:readline'
import {setTimeout as delay} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import {adria} from '../api/client.ts'
import {app} from './native.mjs'

const provider=fileURLToPath(new URL('./fixtures/kool/provider.mjs',import.meta.url))
const tool={name:'project_costs',annotations:{readOnlyHint:true},
  inputSchema:{type:'object',properties:{},additionalProperties:false}}

// One team per launch. `link` is a one-use browser pairing URL. After reopen()
// use the replacement link, client and token on the same fixture object.
export async function launchKool(t,{project='Atlas',cents=12500}={}){
  const dir=await mkdtemp(join(tmpdir(),'adria-kool-'))
  const root=join(dir,'Kool.workspace'),config=join(dir,'tools.json'),log=join(dir,'prompts.jsonl')
  const env={...process.env,HOME:dir,USERPROFILE:dir,ADRIA_CREDENTIAL_STORE:'sqlite'}
  let child,reads=0
  const authorization='Bearer '+randomUUID()
  const readCosts=()=>{reads++;return [{project,cents}]}
  let hosted=false,dispatch
  const mcp=createServer(async(req,res)=>{
    if(req.method!=='POST' || req.url!=='/mcp' || req.headers.authorization!==authorization)
      return res.writeHead(404).end()
    let body=''
    for await(const chunk of req) body+=chunk
    let message
    try{message=JSON.parse(body)}catch{return res.writeHead(400).end()}
    const {id,method,params}=message
    if(id==null) return res.writeHead(202).end()
    const send=data=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({jsonrpc:'2.0',id,...data}))
    if(method==='initialize') return send({result:{protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'Kool',version:'1'}}})
    if(method==='tools/list') return send({result:{tools:[tool]}})
    if(method!=='tools/call' || params?.name!==tool.name || Object.keys(params.arguments??{}).length)
      return send({error:{code:-32602,message:'Only project_costs({}) is available'}})
    if(hosted && !dispatch) return send({error:{code:-32000,message:'No active action'}})
    try{
      const rows=hosted?await dispatch.call('kool.project_costs',{},'read'):readCosts()
      send({result:{content:[{type:'text',text:JSON.stringify(rows)}]}})
    }catch{
      send({error:{code:-32000,message:'Tool access denied'}})
    }
  })
  async function stop(){
    if(child && child.exitCode===null && child.signalCode===null){
      const done=once(child,'exit')
      child.kill()
      await done
    }
  }
  t.after(async()=>{
    await stop()
    mcp.close()
    mcp.closeAllConnections()
    await rm(dir,{recursive:true,force:true,maxRetries:5})
  })
  mcp.listen(0,'127.0.0.1')
  await once(mcp,'listening')
  const url=`http://127.0.0.1:${mcp.address().port}/mcp`
  await mkdir(join(dir,'.adria'))
  await writeFile(join(dir,'.adria','agents.json'),JSON.stringify({Kool:[process.execPath,provider,log]}))
  await writeFile(join(dir,'.adria','selected-agent'),'Kool')
  await writeFile(config,JSON.stringify({mcp:{servers:{kool:{type:'remote',url,headers:{Authorization:authorization}}}},apps:{costs:{read:['kool.project_costs']}}}))
  execFileSync(app,['--init-workspace',root],{env})

  const fixture={
    root,id:'costs',get reads(){return reads},
    readCosts,
    // This fixture owns one service per team, with no scheduled jobs.
    // Once attached, even an unscoped direct request must fail closed.
    attach(){
      hosted=true
      return {
        workspace:()=>fixture.client.workspace(),
        async runAction(body,access){
          if(dispatch) throw Error('Team service busy')
          dispatch=access
          try{return await fixture.client.action(body)}
          finally{dispatch=undefined}
        }
      }
    },
    setCents(value){cents=value},
    async prompts(){return (await readFile(log,'utf8')).trim().split('\n').map(line=>JSON.parse(line))},
    async reopen(){
      await stop()
      child=spawn(app,['--tools',config,'serve','--workspace',root,'--port','0'],{env,stdio:['ignore','pipe','inherit']})
      const {value}=await createInterface({input:child.stdout})[Symbol.asyncIterator]().next()
      if(!value) throw Error('Kool workspace server exited before listening')
      const link=new URL(value)
      const {token}=await adria(link.origin,link.hash.slice(1)).redeem({})
      fixture.client=adria(link.origin,token)
      fixture.token=token
      link.hash=(await fixture.client.pairing({})).code
      fixture.link=link
      return fixture
    }
  }
  const {client}=await fixture.reopen()
  const {revision}=await client.workspace()
  await client.prompt({revision,agent:'Kool',prompt:'Create a project cost dashboard using Kool monthly costs.'})
  for(let i=0;i<400;i++){
    const session=await client.session()
    if(!session.busy){
      if(!session.messages?.some(m=>m.text==='Created the project cost dashboard.')) throw Error(JSON.stringify(session))
      return fixture
    }
    await delay(25)
  }
  throw Error('Kool Genesis prompt timed out')
}
