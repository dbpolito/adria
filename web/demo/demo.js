import {start} from './host.js'
import {chooseAttachment} from './attachment.js'

let load,worker,pending=false
function evaluate(request){
  pending=true
  worker??=new Worker('./evaluate.js',{type:'module'})
  const timeout=setTimeout(()=>fail('Page took too long to respond'),10000)
  function finish(reply){
    clearTimeout(timeout)
    pending=false
    // An '=' prefix distinguishes worker replies from full scene loads.
    load('='+reply,false)
  }
  function fail(message){
    worker.terminate()
    worker=null
    finish('!'+message)
  }
  worker.onerror=()=>fail('Could not run the page')
  worker.onmessage=({data})=>finish(data.error ? '!'+data.error : data.reply)
  worker.postMessage({request})
}

try {
  const response=await fetch('workspace.json')
  if(!response.ok) throw Error('Could not load the examples workspace')
  const workspace=await response.text()
  await start({
    captureScroll:true,
    ready(scene){ load=scene; load(workspace,false) },
    update({request,copySource,corner,groupHandle,panel,light}){
      document.body.classList.toggle('light',!!light)
      if(panel==='attachment') chooseAttachment(name=>load('+'+name,false))
      document.getElementById('surface').style.cursor=corner?'nwse-resize':groupHandle?'grab':''
      document.getElementById('loading')?.remove()
      if(copySource) Promise.resolve().then(()=>navigator.clipboard.writeText(copySource))
        .catch(()=>window.prompt('Copy source',copySource))
      if(request && !pending) evaluate(request)
    }
  })
} catch(error) {
  document.getElementById('loading')?.remove()
  const alert=document.getElementById('error')
  alert.textContent=error.message
  alert.hidden=false
}
