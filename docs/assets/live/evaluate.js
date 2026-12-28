import {runPage,runRequest,previewDatabase} from './programs.js'

const module = fetch('worker.wasm').then(r=>r.arrayBuffer()).then(bytes=>WebAssembly.compile(bytes))
let host
self.onmessage = async ({data:{request,widget,action,resultField,changes}}) => {
  try {
    // A fresh instance also releases the entire VM heap after a failed evaluation.
    const e = new WebAssembly.Instance(await module).exports
    e.__wasm_call_ctors?.()
    if(request) return self.postMessage({reply:runRequest(e,request)})
    if(widget.program.includes(' auto\n') && !host){
      const {instance}=await WebAssembly.instantiate(await fetch('surface.wasm').then(r=>r.arrayBuffer()))
      host=instance.exports
      host.__wasm_call_ctors?.()
    }
    const database=previewDatabase(host,changes)
    let notification,cardDialog
    const result=runPage(e,widget,action,resultField,database,message=>notification=message,dialog=>cardDialog=dialog)
    self.postMessage({widget:result,changes:database.snapshot(),notification,cardDialog})
  } catch(error) { self.postMessage({error:error.message}) }
}
