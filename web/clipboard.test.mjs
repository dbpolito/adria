import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setImmediate} from 'node:timers/promises'
import {runInNewContext} from 'node:vm'

// Exercise the frame handlers without starting a WASM surface or server.
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const connected=read('./connected.js')
const demo=read('./demo/demo.js')
const handlers={
  connected:connected.slice(connected.indexOf('let kitSignature'),connected.indexOf('function changes(frame)'))+'\nupdate',
  demo:'({'+demo.slice(demo.indexOf('update({'),demo.indexOf('\n  })'))+'}).update',
}

for(const [host,source] of Object.entries(handlers)){
  for(const mode of ['missing','throw','reject','success']){
    test(`${host} copy continues the frame: ${mode}`,async()=>{
      const writes=[],fallbacks=[],frames=[]
      const clipboard=mode==='missing'?undefined:{
        writeText(text){
          writes.push(text)
          if(mode==='throw') throw Error('denied')
          if(mode==='reject') return Promise.reject(Error('denied'))
          return Promise.resolve()
        }
      }
      const surface={style:{}}
      const fallback=(...args)=>fallbacks.push(args)
      const update=runInNewContext(source,{
        navigator:{clipboard},window:{prompt:fallback},hostField:fallback,
        document:{body:{classList:{toggle(){}}},querySelector(){},getElementById:id=>id==='surface'?surface:null},
        surface,pending:false,selected:undefined,mode:'',
        changes:frame=>frames.push(frame.request),evaluate:request=>frames.push(request),
      })
      update({copySource:'INV-2048',request:'next'})
      assert.deepEqual(frames,['next'])
      await setImmediate()
      assert.deepEqual(writes,mode==='missing'?[]:['INV-2048'])
      const args=['Copy source','INV-2048']
      if(host==='connected') args.push(true)
      assert.deepEqual(fallbacks,mode==='success'?[]:[args])
    })
  }
}
