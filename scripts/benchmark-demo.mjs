// Usage: node scripts/benchmark-demo.mjs [site-demo | https://.../demo/] [runs]
import {chromium} from '@playwright/test'
import {readFileSync,readdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'

const [, ,source='site-demo',count='5']=process.argv
const latency=Number(process.env.RTT_MS??60)
const mbps=Number(process.env.MBPS??10)
const idle=Number(process.env.IDLE_MS??0)
const remote=/^https?:/.test(source)
let server,url=source
if(!remote){
  const types={html:'text/html',js:'text/javascript',wasm:'application/wasm',json:'application/json',svg:'image/svg+xml',png:'image/png'}
  const files=new Map(readdirSync(source).map(name=>[name,gzipSync(readFileSync(join(source,name)))]))
  // Independent responses: one RTT plus transfer time per compressed asset.
  // The delay is in the server so it applies to worker fetches too.
  server=createServer((req,res)=>{
    const name=req.url.slice(1)||'index.html',body=files.get(name)
    if(!body) return res.writeHead(404).end()
    const transfer=mbps?body.length*8/(1000*mbps):0
    setTimeout(()=>{
      res.writeHead(200,{'Content-Type':types[name.split('.').pop()]||'text/plain','Content-Encoding':'gzip','Cache-Control':'max-age=600'})
      res.end(body)
    },latency+transfer)
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  url=`http://127.0.0.1:${server.address().port}/`
}
const results=[]
try{
  for(let i=0;i<Number(count);i++){
    const browser=await chromium.launch({args:['--disable-gpu']})
    try{
      const page=await browser.newPage({viewport:{width:1100,height:800}})
      page.setDefaultTimeout(15000)
      await page.addInitScript(()=>{
        window.trace={frames:[],requests:[],replies:[],paints:0}
        const clear=CanvasRenderingContext2D.prototype.clearRect
        CanvasRenderingContext2D.prototype.clearRect=function(...args){
          if(this.canvas.id==='labels') trace.paints++
          return clear.apply(this,args)
        }
        function frame(){trace.frames.push(performance.now());requestAnimationFrame(frame)}
        requestAnimationFrame(frame)
        window.Worker=class extends Worker {
          constructor(...args){
            super(...args)
            trace.worker=performance.now()
            this.addEventListener('message',()=>trace.replies.push(performance.now()))
          }
          postMessage(...args){
            trace.requests.push(performance.now())
            super.postMessage(...args)
          }
        }
        addEventListener('pointerdown',()=>trace.down=performance.now(),true)
      })
      await page.goto(url,{waitUntil:'domcontentloaded'})
      const button=name=>page.getByRole('button',{name:new RegExp(name+'$')})
      async function painted(name){
        await button(name).waitFor()
        return page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now()))))
      }
      async function click(name,next){
        const r=await button(name).boundingBox()
        await page.mouse.click(r.x+r.width/2,r.y+r.height/2)
        const end=await painted(next)
        return page.evaluate(end=>Math.round(end-trace.down),end)
      }
      const canvas=Math.round(await painted('Accounts CRM'))
      const idlePaints=idle ? await page.evaluate(async ms=>{
        const start=trace.paints
        await new Promise(resolve=>setTimeout(resolve,ms))
        return trace.paints-start
      },idle) : undefined
      const crm=await click('Accounts CRM','New account')
      const first=await click('New account','Save account')
      const timings=await page.evaluate(()=>{
        const {worker,frames,requests,replies}=trace
        const gaps=frames.slice(1).map((t,i)=>t-frames[i])
        return {workerStart:Math.round(worker),calls:requests.length,
          workerWait:Math.round(replies[0]-requests[0]),longFrames:gaps.filter(g=>g>50).length,
          maxFrame:Math.round(Math.max(...gaps))}
      })
      const cancel=await click('Cancel','New account')
      const repeat=await click('New account','Save account')
      results.push({canvas,crm,first,cancel,repeat,...timings,...(idle?{idlePaints}:{})})
    }finally{await browser.close()}
  }
  const median=Object.fromEntries(Object.keys(results[0]).map(k=>[k,results.map(r=>r[k]).sort((a,b)=>a-b)[Math.floor(results.length/2)]]))
  console.log(JSON.stringify({source,network:remote?'live':{latency,mbps},idle,median,results},null,2))
}finally{server?.close()}
