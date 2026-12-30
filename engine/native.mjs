import {execFile,spawn} from 'node:child_process'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {isAbsolute,join} from 'node:path'
import {createInterface} from 'node:readline'
import {adria} from '../api/client.ts'

const timeout=15000

function batch(binary,args,options,input=''){
  return new Promise((resolve,reject)=>{
    const child=execFile(binary,args,{...options,maxBuffer:16*1024*1024},(error,stdout)=>{
      if(error) reject(error)
      else resolve(stdout)
    })
    // Wait for execFile to reap the child before removing its private home.
    child.stdin.on('error',()=>child.kill('SIGKILL'))
    child.stdin.end(input)
  })
}

async function connected(binary,args,options,request){
  const child=spawn(binary,args,{...options,stdio:['ignore','pipe','ignore']})
  const closed=new Promise(resolve=>child.once('close',resolve))
  const lines=createInterface({input:child.stdout})
  let timer,finished=false
  async function submit(){
    const {value}=await lines[Symbol.asyncIterator]().next()
    const link=new URL(value)
    if(link.origin!==`http://127.0.0.1:${link.port}` || !link.hash || finished) throw Error()
    const {token}=await adria(link.origin,link.hash.slice(1)).redeem({})
    if(finished || !token) throw Error()
    return request(adria(link.origin,token))
  }
  try{
    return await Promise.race([
      new Promise((_,reject)=>{
        child.once('error',reject)
        timer=setTimeout(reject,timeout)
      }),
      submit()
    ])
  }finally{
    finished=true
    clearTimeout(timer)
    lines.close()
    child.kill('SIGKILL')
    await closed
  }
}

// The host authorizes each operation and supplies a trusted, tenant-bound root.
export function nativeWorkspace({binary,root}){
  if(!isAbsolute(binary)||!isAbsolute(root)) throw TypeError('Absolute binary and workspace paths required')

  async function run(operation,fn){
    try{
      const home=await mkdtemp(join(tmpdir(),'adria-engine-'))
      try{
        const config=join(home,'tools.json')
        await writeFile(config,'{}')
        const options={cwd:home,env:{HOME:home,USERPROFILE:home,PATH:''},timeout,killSignal:'SIGKILL'}
        return await fn(['--tools',config],options)
      }finally{
        await rm(home,{recursive:true,force:true})
      }
    }catch{
      // Child errors can contain stderr, source, paths or pairing credentials.
      throw Error(`Native workspace ${operation} failed`)
    }
  }

  const serve=(operation,request)=>run(operation,(flags,options)=>
    connected(binary,[...flags,'serve','--workspace',root,'--port','0'],options,request))

  return {
    initialize:()=>run('initialization',async(flags,options)=>{
      await batch(binary,[...flags,'--init-workspace',root],options)
    }),
    call:(name,args={})=>run('MCP call',async(flags,options)=>{
      const messages=[
        {id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'adria-engine',version:'1'}}},
        {method:'notifications/initialized'},
        {id:2,method:'tools/call',params:{name,arguments:args}}
      ]
      const input=messages.map(message=>JSON.stringify({jsonrpc:'2.0',...message})+'\n').join('')
      const output=await batch(binary,['--mcp','--workspace',root,...flags],options,input)
      const [hello,reply]=output.trim().split('\n').map(line=>JSON.parse(line))
      if(hello.id!==1||!hello.result||reply.id!==2||reply.result.isError||!reply.result.structuredContent) throw Error()
      return reply.result.structuredContent
    }),
    workspace:()=>serve('snapshot',client=>client.workspace()),
    action:body=>serve('action',client=>{
      if(!body||typeof body!=='object'||Array.isArray(body)) throw TypeError()
      // Submit exactly once, using the caller's revision even on conflict.
      return client.action(body)
    })
  }
}
