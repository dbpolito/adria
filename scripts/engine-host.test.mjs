import test from 'node:test'
import assert from 'node:assert/strict'
import {createEngine} from '../engine/index.mjs'

function fixture(){
  const sessions=new Map()
  const teams=new Map()
  const audit=[]
  for(const team of ['one','two']){
    sessions.set(team,{team,user:'owner'})
    teams.set(team,{readers:new Set(),allowed:true,granted:true,credentials:'private-'+team,
      cache:new Map(),history:[],writes:0,version:'1',perMinute:100})
  }
  const host={
    version:1,identify:session=>sessions.get(session),
    authorize({team,user},app,op){
      return app==='costs' && (user==='owner' ||
        teams.get(team).readers.has(user) && ['workspace','render','run'].includes(op))
    },
    limits:team=>({concurrency:1,perMinute:teams.get(team).perMinute}),
    audit:record=>audit.push(record),
    storage(team,app){
      const t=teams.get(team)
      return {workspace:()=>({id:app,title:team}),runAction:args=>args}
    },
    share:({team},app,{user,allow})=>{
      const readers=teams.get(team).readers
      if(allow) readers.add(user)
      else readers.delete(user)
    },
    tools({team}){
      const t=teams.get(team)
      return ['read','write'].map(mode=>({mode,name:'kool.'+mode,allowed:t.allowed,granted:t.granted,
        version:t.version,call({project}){
          assert.equal(t.credentials,'private-'+team)
          if(mode==='write') t.writes++
          if(!t.cache.has(project)) t.cache.set(project,team+'-'+project)
          return t.cache.get(project)
        }}))
    },
    confirm:()=>false,
    async generate({team},app,{prompt},{catalog,read}){
      assert.deepEqual(catalog,[{mode:'read',name:'kool.read'}])
      const t=teams.get(team)
      t.history.push(prompt)
      return {messages:[...t.history],result:await read('kool.read',{project:1})}
    }
  }
  return {host,engine:createEngine(host),teams,sessions,audit}
}

test('host v1 isolates overlapping resources, provider history, tools and queued reads after revocation',async()=>{
  const {engine,teams,sessions,audit}=fixture()
  const one=await engine.open('one','costs'),two=await engine.open('two','costs')
  for(const [team,handle] of [['one',one],['two',two]]){
    assert.equal((await handle.request('workspace')).title,team)
    const prompt='private prompt '+team
    assert.deepEqual(await handle.request('generate',{prompt}),{messages:[prompt],result:team+'-1'})
  }
  const job=one.queueRead('kool.read',{project:1})
  teams.get('one').granted=false
  await assert.rejects(job(),/Access denied/)
  assert.deepEqual(await one.request('discover'),[])
  teams.get('one').granted=true
  teams.get('one').allowed=false
  await assert.rejects(job(),/Access denied/)
  assert.equal(await two.queueRead('kool.read',{project:1})(),'two-1')
  sessions.set('one',{user:'owner',team:'two'})
  await assert.rejects(one.request('workspace'),/Access denied/)
  await assert.rejects(job(),/Access denied/)
  assert.ok(audit.some(e=>e.background && e.outcome==='denied'))
  assert.doesNotMatch(JSON.stringify(audit),/prompt|private|project|kool\./)
})

test('sharing grants only run access and changing membership invalidates existing handles',async()=>{
  const {engine,sessions}=fixture()
  sessions.set('guest',{team:'one',user:'guest'})
  const owner=await engine.open('one','costs'),guest=await engine.open('guest','costs')
  await assert.rejects(guest.request('workspace'))
  await owner.request('share',{user:'guest',allow:true})
  assert.equal((await guest.request('run',{confirmed:true})).confirmed,false)
  await assert.rejects(guest.request('run',{action:'onClick:send',confirmed:true}),/Access denied/)
  for(const op of ['create','load','save','share','generate','invoke']) await assert.rejects(guest.request(op))
  await owner.request('share',{user:'guest',allow:false})
  await assert.rejects(guest.request('workspace'))
})

test('run refuses raw service clients and retires callback access when dispatch ends',async()=>{
  const {engine,host}=fixture()
  const page=await engine.open('one','costs')
  let called=false,access
  host.storage=()=>({action(){called=true}})
  await assert.rejects(page.request('run'),/Access denied/)
  assert.equal(called,false)
  host.storage=()=>({runAction(body,scope){access=scope}})
  await page.request('run')
  await assert.rejects(access.call('kool.read',{project:1},'read'),/Access denied/)
})

test('confirmation binds to an unchanged grant and uncertain writes are never retried',async()=>{
  const {engine,host,teams}=fixture()
  const t=teams.get('one'),handle=await engine.open('one','costs')
  const write=()=>handle.request('invoke',{tool:'kool.write',params:{project:1},confirmed:true})
  await assert.rejects(write())
  host.confirm=()=>{t.version='2';return true}
  await assert.rejects(write())
  host.confirm=()=>true
  await assert.rejects(handle.queueRead('kool.write',{project:1})())
  assert.equal(t.writes,0)
  const tools=host.tools
  host.tools=identity=>tools(identity).map(tool=>({...tool,call(params){tool.call(params);throw Error('Lost response')}}))
  await assert.rejects(write(),/Lost response/)
  assert.equal(t.writes,1)
})

test('tenant limits contain concurrent and repeated work without blocking other tenants',async()=>{
  const {engine,teams,host}=fixture()
  const one=await engine.open('one','costs'),two=await engine.open('two','costs')
  const {promise,resolve}=Promise.withResolvers()
  const started=Promise.withResolvers()
  host.generate=()=>{started.resolve();return promise}
  const busy=one.request('generate')
  await started.promise
  await assert.rejects(one.request('workspace'),/Tenant execution limit/)
  assert.equal((await two.request('workspace')).title,'two')
  resolve('done')
  await busy
  teams.get('one').perMinute=1
  await assert.rejects(one.request('workspace'),/Tenant execution limit/)
})
