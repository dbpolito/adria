import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {get} from 'node:http'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {gunzipSync} from 'node:zlib'
import {app} from './native.mjs'

const {values:{build,desktop,api,binary:external}}=parseArgs({options:{
  build:{type:'boolean'},desktop:{type:'boolean'},api:{type:'boolean'},binary:{type:'string'}
}})
assert(!(desktop && api),'Choose only one of --desktop and --api')
assert(external===undefined || (external && !build),'--binary requires a path and excludes --build')
const root=fileURLToPath(new URL('../',import.meta.url))
const bundle=build && process.platform==='darwin'
const binary=external?resolve(external):bundle?join(root,'.adria-build/Adria.app/Contents/MacOS/Adria'):app
if(build){
  assert(['linux','darwin'].includes(process.platform),'Use the platform build workflow instead')
  const make=target=>execFileSync('make',[target],{cwd:root,stdio:'inherit'})
  make(desktop || api?'rebuild':'web')
  if(bundle) make('mac-app')
}

async function checkServer(workspace,env){
  const child=spawn(binary,['serve','--workspace',workspace,'--port','0'],{
    cwd:env.HOME,env,stdio:['ignore','pipe','ignore']
  })
  const lines=createInterface({input:child.stdout})
  const timeout=setTimeout(()=>child.kill('SIGKILL'),15000)
  try{
    const [first]=await Promise.race([
      once(lines,'line'),
      once(child,'exit').then(()=>{throw Error('Server exited before listening')})
    ])
    clearTimeout(timeout)
    // Keep the single-use link and session token out of logs and command lines.
    assert(/^http:\/\/127\.0\.0\.1:\d+\/#\S+$/.test(first),'Expected a loopback pairing link')
    const link=new URL(first)
    async function request(path,token,data,status=200){
      const response=await fetch(link.origin+path,{
        redirect:'error',signal:AbortSignal.timeout(10000),
        headers:token?{Authorization:`Bearer ${token}`,'Content-Type':'application/json'}:{},
        method:data===undefined?'GET':'POST',body:JSON.stringify(data)
      })
      assert.equal(response.status,status,`${path}: HTTP ${response.status}, expected ${status}`)
      return response
    }
    if(!api){
      console.log('Checking embedded web client')
      assert.match(await (await request('/')).text(),/src="connected\.js"/)
      assert.ok((await (await request('/connected.js')).text()).includes('/api/v1/'))
      // Node 24's fetch parser can assert on EOF while a large response is paused.
      const wasm=await new Promise((resolve,reject)=>{
        get(link.origin+'/surface.wasm',{signal:AbortSignal.timeout(10000)},res=>{
          const chunks=[]
          res.on('error',reject)
          res.on('data',chunk=>chunks.push(chunk))
          res.on('end',()=>resolve({status:res.statusCode,encoding:res.headers['content-encoding'],bytes:Buffer.concat(chunks)}))
        }).on('error',reject)
      })
      assert.equal(wasm.status,200)
      assert.equal(wasm.encoding,'gzip')
      assert.ok(WebAssembly.validate(gunzipSync(wasm.bytes)))
    }
    console.log('Checking authentication, status and counter action')
    const code=link.hash.slice(1)
    await request('/api/v1/workspace',undefined,undefined,401)
    const {token}=await (await request('/api/v1/pair',code,{})).json()
    assert.ok(token)
    await request('/api/v1/pair',code,{},401)
    const call=async(path,data)=>(await request('/api/v1/'+path,token,data)).json()
    const {revision,connected}=await call('workspace')
    assert.ok(Number.isInteger(revision))
    assert.equal((await call('status')).revision,revision)
    const [widget]=connected.widgets
    const action=widget.detail.column[2].onClick.script
    const next=await call('actions',{revision,id:widget.id,action})
    assert.equal(next.revision,revision+1)
    assert.equal(next.connected.widgets[0].state.count,1)
  }finally{
    clearTimeout(timeout)
    lines.close()
    if(child.pid && child.exitCode===null && child.signalCode===null){
      const exit=once(child,'exit')
      const force=setTimeout(()=>child.kill('SIGKILL'),5000)
      child.kill()
      try{await exit}finally{clearTimeout(force)}
      assert.notEqual(child.signalCode,'SIGKILL','Server failed to stop on SIGTERM')
    }
  }
}

const home=await mkdtemp(join(tmpdir(),'adria-smoke-'))
try{
  const env={HOME:home,USERPROFILE:home,PATH:process.env.PATH,TMPDIR:home}
  const cli=(...args)=>execFileSync(binary,args,{cwd:home,env,encoding:'utf8',timeout:15000})
  const workspace=join(home,'Test'),backup=join(home,'Backup'),restored=join(home,'Restored')
  const count=root=>JSON.parse(cli('--compile-workspace',root)).widgets[0].state.count
  console.log('Checking desktop workspace initialization and compilation')
  const resources=binary.endsWith('/Contents/MacOS/Adria')?resolve(dirname(binary),'../Resources'):dirname(binary)
  const demo=JSON.parse(cli('--compile-demo'))
  assert.equal(demo.showcaseLayout,true)
  assert.ok(demo.workspace.widgets.some(widget=>widget.id==='gallery'))
  assert.ok(Object.keys(demo.samples).length>0)
  cli('--init-workspace',workspace,join(resources,'examples/counter.js'))
  assert.equal(count(workspace),0)
  if(!desktop) await checkServer(workspace,env)
  console.log('Checking persistence, backup and restore')
  assert.equal(count(workspace),desktop?0:1)
  cli('--backup-workspace',workspace,backup)
  cli('--restore-workspace',backup,restored)
  assert.equal(count(restored),desktop?0:1)
}finally{
  await rm(home,{recursive:true,force:true,maxRetries:5})
}
console.log(`Passed: ${desktop?'desktop':api?'desktop + API':'desktop + self-hosted web'} (${process.platform}/${process.arch})`)
