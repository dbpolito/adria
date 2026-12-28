import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,writeFile,readFile,stat,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {app} from './native.mjs'

async function manager(t,config={}){
  const dir=await mkdtemp(join(tmpdir(),'adria-native-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,'tools.json')
  await writeFile(file,JSON.stringify(config))
  const env={...process.env,PATH:dir,HOME:dir,USERPROFILE:dir,ADRIA_CREDENTIAL_STORE:process.env.ADRIA_TEST_VAULT?'system':'sqlite'}
  const run=async(op,options={})=>{
    const {stdout}=await promisify(execFile)(app,['--manage',file,JSON.stringify({op,name:'demo',...options})],{env,timeout:15000})
    return JSON.parse(stdout)
  }
  return {run,dir,file}
}

test('built-in manager preserves unrelated REST grants and hides private settings',async t=>{
  const {run,file}=await manager(t,{api:{existing:{list:{url:'https://example.org',headers:{Authorization:'private'}}}},
    apps:{sample:{read:['existing.list']}}})
  for(const address of ['https://user:private@example.org/mcp','https://example.org/mcp?token=private','http://example.org']){
    const rejected=await run('add',{kind:'remote',address})
    assert.equal(rejected.ok,false)
    assert.doesNotMatch(JSON.stringify(rejected),/private/)
  }
  const added=await run('add',{kind:'local',address:'["demo","private argument"]'})
  assert.equal(added.ok,true,added.message)
  if(process.platform!=='win32') assert.equal((await stat(file)).mode&0o077,0)
  // macOS resolves the temporary directory under /private/var.
  assert.doesNotMatch(JSON.stringify({...added,config:undefined}),/private/)
  assert.equal(added.rows[0].access,'all')
  assert.deepEqual(added.grants,['sample:read:existing.list'])
  assert.equal((await run('grant',{app:'sample',tool:'list',access:'read'})).grants.length,2)
  assert.equal((await run('disable')).rows[0].disabled,true)
  assert.equal((await run('enable')).rows[0].disabled,false)
  const removed=await run('remove')
  assert.deepEqual(removed.rows,[])
  assert.deepEqual(removed.grants,['sample:read:existing.list'])
  assert.match(await readFile(file,'utf8'),/private/)
})

// Use a temporary browser launcher to drive the real loopback callback.
test('native OAuth discovery, PKCE, SQLite refresh and sign-out',{skip:process.platform==='win32'},async t=>{
  let refreshes=0
  const server=createServer(async(req,res)=>{
    const send=(data,status=200)=>{
      res.writeHead(status,{'Content-Type':'application/json'})
      res.end(JSON.stringify(data))
    }
    let body=''
    for await(const chunk of req) body+=chunk
    if(req.url.startsWith('/.well-known/oauth-protected-resource'))
      return send({resource:root+'/mcp',authorization_servers:[root]})
    if(req.url==='/.well-known/oauth-authorization-server')
      return send({issuer:root,authorization_endpoint:root+'/authorize',registration_endpoint:root+'/register',
        token_endpoint:root+'/token',code_challenge_methods_supported:['S256']})
    if(req.url==='/register') return send({...JSON.parse(body),client_id:'desktop'},201)
    if(req.url==='/token'){
      const params=new URLSearchParams(body)
      if(params.get('grant_type')==='refresh_token'){
        assert.equal(params.get('refresh_token'),'first')
        refreshes++
        return send({access_token:'second',refresh_token:'rotated',expires_in:3600})
      }
      const verifier=params.get('code_verifier')
      assert.equal(createHash('sha256').update(verifier).digest('base64url'),params.get('code'))
      return send({access_token:'initial',refresh_token:'first',expires_in:1})
    }
    if(!['Bearer initial','Bearer second'].includes(req.headers.authorization)){
      res.setHeader('WWW-Authenticate',`Bearer resource_metadata="${root}/.well-known/oauth-protected-resource"`)
      return send({},401)
    }
    const {id,method,params}=JSON.parse(body)
    if(!id){res.writeHead(202);return res.end()}
    const result=method==='initialize'?{protocolVersion:params.protocolVersion,capabilities:{tools:{}}}:{tools:[{name:'list',inputSchema:{type:'object'}}]}
    res.writeHead(200,{'Content-Type':'text/event-stream','Mcp-Session-Id':'session'})
    res.end('event: message\ndata: '+JSON.stringify({jsonrpc:'2.0',id,result})+'\n\n')
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const root=`http://127.0.0.1:${server.address().port}`
  const {run,dir,file}=await manager(t,{mcp:{servers:{demo:{type:'remote',url:root+'/mcp'}}}})
  const launcher=join(dir,process.platform==='darwin'?'open':'xdg-open')
  await writeFile(launcher,`#!${process.execPath}
    ;(async()=>{
      const q=new URL(process.argv[2]).searchParams
      if(q.get('code_challenge_method')!=='S256') process.exit(1)
      const redirect=q.get('redirect_uri')+'?code='+q.get('code_challenge')+'&state='
      if((await fetch(redirect+'bad')).status!==400) process.exit(1)
      await fetch(redirect+q.get('state'))
    })()
  `,{mode:0o700})
  assert.match((await run('connect')).message,/Sign in required/)
  const login=await run('login')
  assert.equal(login.ok,true,login.message)
  assert.deepEqual(login.tools,['list'])
  assert.equal(login.rows[0].signed,true)
  assert.doesNotMatch(JSON.stringify(login)+await readFile(file,'utf8'),/initial|rotated|second/)
  assert.equal((await run('connect')).ok,true)
  assert.equal(refreshes,1)
  const path=join(dir,'.adria','auth.sqlite')
  if(process.env.ADRIA_TEST_VAULT){
    assert.equal((await run('logout')).rows[0].signed,false)
    await assert.rejects(stat(path),{code:'ENOENT'})
    assert.match((await run('connect')).message,/Sign in required/)
    return
  }
  assert.equal((await stat(path)).mode&0o077,0)
  const db=new DatabaseSync(path)
  t.after(()=>db.close())
  assert.match(db.prepare('SELECT session FROM mcp_oauth').get().session,/rotated/)
  assert.equal((await run('logout')).rows[0].signed,false)
  assert.equal(db.prepare('SELECT count(*) n FROM mcp_oauth').get().n,0)
  assert.match((await run('connect')).message,/Sign in required/)
})
