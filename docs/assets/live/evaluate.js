import {runPage,runRequest,previewDatabase,isRetired} from './programs.js'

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
      instance.exports.__wasm_call_ctors?.()
      host=instance.exports
    }
    const database=previewDatabase(host,changes)
    let notification,cardDialog
    const result=runPage(e,widget,action,resultField,database,message=>notification=message,dialog=>cardDialog=dialog)
    self.postMessage({widget:result,changes:database.snapshot(),notification,cardDialog})
  } catch(error) {
    if(isRetired(host)) host=undefined
    self.postMessage({error:error?.message ?? String(error)})
  }
}
