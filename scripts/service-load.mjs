// Linux, existing binary only. Run from the repository root.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {tmpdir,cpus,release} from 'node:os'
import {join} from 'node:path'
import {createInterface} from 'node:readline'
import {setTimeout as delay} from 'node:timers/promises'

const clients=4,rounds=84,intervalMs=10000
const hz=Number(execFileSync('getconf',['CLK_TCK']))
const now=()=>performance.now()
const round=n=>Math.round(n*100)/100
const dir=await mkdtemp(join(tmpdir(),'adria-load-'))
const env={HOME:dir,USERPROFILE:dir,PATH:process.env.PATH,NO_PROXY:'127.0.0.1'}
const hits=[]
const fixture=createServer((req,res)=>{
  if(req.method!=='GET'||req.url!=='/rows') return res.writeHead(404).end()
  hits.push(now())
  res.writeHead(200,{'Content-Type':'application/json'})
  res.end('[{"name":"Ada"}]')
})
let child
async function resources(){
  const base=`/proc/${child.pid}`
  const stat=(await readFile(base+'/stat','utf8')).split(' ')
  const status=await readFile(base+'/status','utf8')
  const mib=field=>round(Number(status.match(new RegExp(`${field}:\\s+(\\d+) kB`))[1])/1024)
  return {ticks:Number(stat[13])+Number(stat[14]),rss:mib('VmRSS'),peak:mib('VmHWM')}
}
function latency(values){
  values.sort((a,b)=>a-b)
  const pct=p=>round(values[Math.ceil(values.length*p)-1])
  return {n:values.length,p50:pct(.5),p95:pct(.95),max:pct(1)}
}
try {
  fixture.listen(0,'127.0.0.1')
  await once(fixture,'listening')
  const root=join(dir,'load.workspace'),config=join(dir,'tools.json')
  const counter=join(dir,'counter.js'),monitor=join(dir,'monitor.js')
  await writeFile(counter,`export default function Counter({ui,state}){
    return ui.button("Add").key("add").onClick(()=>{state.count++})
  }
export const defaults = {"count":0}`)
  await writeFile(monitor,`export default function Monitor({ui,query,tools}){
    return ui.resourceTable(query("rows",()=>tools.demo.list({}),{every:${intervalMs/1000},background:true}),[ui.tableColumn("name")])
  }`)
  await writeFile(config,JSON.stringify({
    api:{demo:{list:{url:`http://127.0.0.1:${fixture.address().port}/rows`}}},
    apps:{monitor:{read:['demo.list']}}
  }))
  const flags=['--tools',config]
  execFileSync('./adria',[...flags,'--init-workspace',root,counter,monitor],{env,timeout:5000,killSignal:'SIGKILL'})
  hits.length=0
  child=spawn('./adria',[...flags,'serve','--workspace',root,'--port','0'],{
    env,stdio:['ignore','pipe','inherit'],timeout:45000,killSignal:'SIGKILL'
  })
  const {value}=await createInterface({input:child.stdout})[Symbol.asyncIterator]().next()
  const link=new URL(value)
  assert.equal(link.hostname,'127.0.0.1')
  async function call(token,path,data,times){
    const start=now()
    const response=await fetch(`${link.origin}/api/v1/${path}`,{
      method:data?'POST':'GET',body:JSON.stringify(data),redirect:'error',
      headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(3000)
    })
    const body=await response.json()
    if(path==='actions'&&response.status===409){
      conflicts.push(now()-start)
      return null
    }
    assert.equal(response.status,200,`${path}: ${JSON.stringify(body)}`)
    times?.push(now()-start)
    return body
  }
  const tokens=[(await call(link.hash.slice(1),'pair',{})).token]
  while(tokens.length<clients){
    const {code}=await call(tokens[0],'pairing',{})
    tokens.push((await call(code,'pair',{})).token)
  }
  const jobs=()=>call(tokens[0],'jobs')
  const initial=await call(tokens[0],'workspace')
  assert.deepEqual((await jobs()).apps,['monitor'])
  assert.equal(initial.connected.widgets.find(w=>w.id==='monitor').detail.table[1][0],'Ada')
  const reads=[],writes=[],conflicts=[]
  const before=await resources(),start=now()
  function check(snapshot,i){
    assert.equal(snapshot.revision,initial.revision+i)
    assert.equal(snapshot.connected.widgets.find(w=>w.id==='counter').state.count,i)
  }
  for(let i=0;i<rounds;i++){
    const snapshots=await Promise.all(tokens.map(t=>call(t,'workspace',undefined,reads)))
    for(const snapshot of snapshots) check(snapshot,i)
    const winners=(await Promise.all(tokens.map((t,j)=>call(t,'actions',{
      revision:snapshots[j].revision,id:'counter',action:'onClick:add'
    },writes)))).filter(Boolean)
    assert.equal(winners.length,1)
    check(winners[0],i+1)
    await delay(250)
  }
  check(await call(tokens[0],'workspace'),rounds)
  const end=now(),after=await resources()
  const scheduled=hits.filter(t=>t>=start&&t<=end)
  const offsets=scheduled.map(t=>round(t-start))
  const gaps=scheduled.slice(1).map((t,i)=>round(t-scheduled[i]))
  const finalJobs=await jobs()
  console.log(JSON.stringify({
    node:process.version,kernel:release(),cpu:cpus()[0].model,clients,rounds,elapsedMs:round(end-start),
    latencyMs:{workspace:latency(reads),commit:latency(writes),conflict:latency(conflicts)},
    jobs:{intervalMs,nominal:Math.floor((end-start)/intervalMs),observed:offsets.length,offsets,gaps,finalJobs},
    server:{cpuMs:(after.ticks-before.ticks)*1000/hz,rssStartMiB:before.rss,rssEndMiB:after.rss,peakMiB:after.peak}
  },null,2))
  assert.equal(finalJobs.paused,false)
  assert.deepEqual(finalJobs.apps,['monitor'])
  assert.ok(scheduled.length>=2,'Expected recurring background reads')
  for(const [i,offset] of offsets.entries()){
    assert.ok(Math.abs(offset-(i+1)*intervalMs)<2000,'Unexpected background read timing')
  }
} finally {
  if(child?.pid&&child.exitCode===null&&child.signalCode===null){
    const exit=once(child,'exit')
    child.kill('SIGKILL')
    await exit
  }
  fixture.close()
  fixture.closeAllConnections()
  await rm(dir,{recursive:true,force:true})
}
