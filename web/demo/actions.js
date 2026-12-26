const compiled=WebAssembly.compileStreaming(fetch('worker.wasm'))
self.onmessage=async ({data})=>{
  try {
    const e=new WebAssembly.Instance(await compiled).exports
    e.__wasm_call_ctors?.()
    const bytes=new TextEncoder().encode(JSON.stringify(data))
    const input=e.blood_alloc(bytes.length,16),output=e.blood_alloc(524288,16)
    if(!input || !output) throw Error('Insufficient memory')
    new Uint8Array(e.memory.buffer,input,bytes.length).set(bytes)
    const size=e.run_page(input,bytes.length,output,524288)
    if(!size) throw Error('Page returned no output')
    self.postMessage(new TextDecoder().decode(new Uint8Array(e.memory.buffer,output,size)))
  } catch(error) { self.postMessage('!'+error.message) }
}
