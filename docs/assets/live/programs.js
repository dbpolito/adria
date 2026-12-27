const encoder=new TextEncoder()
const decoder=new TextDecoder()
const maxReply=512*1024

// Both the workspace and single-page playground use the native worker protocol.
export function runRequest(e,request) {
  const bytes=encoder.encode(JSON.stringify(request))
  if(bytes.length>576*1024) throw Error('Worker request exceeds 576 KiB.')
  const input=e.blood_alloc(bytes.length,16)
  const output=e.blood_alloc(maxReply,16)
  try {
    if(!input || !output) throw Error('Could not allocate page buffers.')
    new Uint8Array(e.memory.buffer,input,bytes.length).set(bytes)
    const size=e.run_page(input,bytes.length,output,maxReply)
    const reply=decoder.decode(new Uint8Array(e.memory.buffer,output,size))
    if(!size || reply.startsWith('!')) throw Error(reply.slice(1)||'Page returned no output.')
    return reply
  } finally {
    if(input) e.blood_free(input,bytes.length)
    if(output) e.blood_free(output,maxReply)
  }
}

export function runPage(e,widget,action,resultField='') {
  if(!/^export default function \s*[A-Za-z_][A-Za-z0-9_]{0,39}\s*\(/.test(widget.program.trim()))
    throw Error('Start with export default function Name({ ui, state })')
  if(encoder.encode(widget.program).length>131072) throw Error('Page source exceeds 131072 UTF-8 bytes.')
  // Keep the first mount's defaults independent of later edits, including nested values.
  const initialState=structuredClone(widget.initialState ?? widget.state ?? {})
  widget={...widget,initialState,state:widget.state ?? structuredClone(initialState)}
  const text=runRequest(e,{id:widget.id,action,resultField,widgets:[widget]})
  const response=JSON.parse(text)
  const patches=resultField?[response]:response.patches
  if(patches.length!==1 || patches[0].update!==widget.id) throw Error('Preview supports one editable widget.')
  const {update,state,...fields}=patches[0]
  return {...widget,...fields,state:{...widget.state,...state}}
}
