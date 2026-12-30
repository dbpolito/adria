const encoder=new TextEncoder()
const decoder=new TextDecoder()
const maxReply=512*1024
const retired=new WeakMap()

export function isRetired(e) {
  return retired.has(e)
}

// Host exceptions can escape an export without setting Blood's trap record.
// Remember the first failure even when callers retain the exports object.
function call(e,method,...args) {
  if(!e) throw Error('Database host unavailable.')
  if(retired.has(e)) throw retired.get(e)
  try {
    return e[method](...args)
  } catch(error) {
    retired.set(e,error)
    throw error
  }
}

// Both the workspace and single-page playground use the native worker protocol.
export function runRequest(e,request) {
  return invoke(e,'run_page',request)
}

function invoke(e,method,request) {
  const bytes=encoder.encode(JSON.stringify(request))
  if(bytes.length>576*1024) throw Error('Worker request exceeds 576 KiB.')
  const input=call(e,'blood_alloc',bytes.length,16)
  const output=call(e,'blood_alloc',maxReply,16)
  function release() {
    if(input) call(e,'blood_free',input,bytes.length)
    if(output) call(e,'blood_free',output,maxReply)
  }
  let reply
  try {
    if(!input || !output) throw Error('Could not allocate page buffers.')
    new Uint8Array(e.memory.buffer,input,bytes.length).set(bytes)
    const size=call(e,method,input,bytes.length,output,maxReply)
    reply=decoder.decode(new Uint8Array(e.memory.buffer,output,size))
    if(!size || reply.startsWith('!')) throw Error(reply.slice(1)||(method==='preview_query'?'Database query failed. Check columns, unique values and references.':'Page returned no output.'))
  } catch(error) {
    // A protocol error still owns live buffers. Preserve it if cleanup traps.
    if(!isRetired(e)) {
      try { release() } catch {}
    }
    throw error
  }
  release()
  return reply
}

// Single-page editors have no workspace host. Keep successful operations
// outside the widget and replay them through the same Blood SQLite host.
export function previewDatabase(host,changes=[]) {
  return {
    snapshot(){return changes},
    read(query){return JSON.parse(invoke(host,'preview_query',{changes,query,action:'mount',state:{}})).value},
    evaluate(e,request){
      const pending=changes.slice()
      const answers=[]
      const action=request.action || 'mount'
      const current=request.widgets.find(widget=>widget.id===request.id)?.state
      while(true){
        const reply=runRequest(e,{...request,answers})
        if(!reply.startsWith('@')) return {reply,commit(){changes=pending}}
        if(answers.length>=32 || encoder.encode(reply).length>65537) throw Error('Database request budget exceeded.')
        const query=JSON.parse(reply.slice(1))
        // Only the target widget's existing binding can authorize a mount sync.
        const binding=action==='mount' && query.op==='sync' && Object.hasOwn(current??{},query.name)
        const state=binding?{[query.name]:current[query.name]}:{}
        const {changed,value}=JSON.parse(invoke(host,'preview_query',{changes:pending,query,action,state}))
        if(changed) pending.push(query)
        answers.push({query,value})
      }
    }
  }
}

export function runPage(e,widget,action,resultField='',database,onNotify,onCardDialog) {
  if(!/^export default function \s*[A-Za-z_][A-Za-z0-9_]{0,39}\s*\(/.test(widget.program.trim()))
    throw Error('Start with export default function Name({ ui, state })')
  if(encoder.encode(widget.program).length>131072) throw Error('Page source exceeds 131072 UTF-8 bytes.')
  // Keep the first mount's defaults independent of later edits, including nested values.
  const initialState=structuredClone(widget.initialState ?? widget.state ?? {})
  widget={...widget,initialState,state:widget.state ?? structuredClone(initialState)}
  const request={id:widget.id,action,resultField,widgets:[widget]}
  const transaction=database?.evaluate(e,request)
  const response=JSON.parse(transaction?.reply ?? runRequest(e,request))
  const patches=resultField?[response]:response.patches
  if(patches.length!==1 || patches[0].update!==widget.id) throw Error('Preview supports one editable widget.')
  const {update,state,...fields}=patches[0]
  transaction?.commit()
  if(response.notification) onNotify?.(response.notification)
  if(response.cardDialog) onCardDialog?.(response.cardDialog)
  return {...widget,...fields,state:{...widget.state,...state}}
}
