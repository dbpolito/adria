import {runPage} from './programs.js'

const module = fetch('worker.wasm').then(r=>r.arrayBuffer()).then(bytes=>WebAssembly.compile(bytes))
self.onmessage = async ({data:{widget,action,resultField}}) => {
  try {
    // A fresh instance also releases the entire VM heap after a failed evaluation.
    const e = new WebAssembly.Instance(await module).exports
    e.__wasm_call_ctors?.()
    self.postMessage({widget:runPage(e,widget,action,resultField)})
  } catch(error) { self.postMessage({error:error.message}) }
}
