import {runPage,runRequest,previewDatabase,isRetired} from './programs.js'

async function compileWorker(){
  const response=await fetch('worker.wasm',{priority:'low'})
  if(response.ok===false) throw Error(`worker.wasm: HTTP ${response.status}`)
  if(WebAssembly.compileStreaming && response.headers.get('Content-Type')==='application/wasm')
    return WebAssembly.compileStreaming(response)
  // Offline previews supply an untyped Response.
  return WebAssembly.compile(await response.arrayBuffer())
}
// A speculative download can fail before the first action. Retry on demand.
let module
function prepare(){
  module=compileWorker()
  module.catch(()=>{ module=null })
}
prepare()
let host,worker
function openWorker(module){
  const e=new WebAssembly.Instance(module).exports
  e.__wasm_call_ctors?.()
  if(!e.open_script_cache) return e
  const cache=e.open_script_cache()
  return {...e,run_page:e.run_cached_page.bind(null,cache)}
}
self.onmessage = async ({data:{request,widget,action,resultField,changes}}) => {
  try {
    if(!module) prepare()
    // Keep compiled code across messages. Each call still builds a fresh VM.
    const e=worker??=openWorker(await module)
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
    worker=undefined
    if(isRetired(host)) host=undefined
    self.postMessage({error:error?.message ?? String(error)})
  }
}
