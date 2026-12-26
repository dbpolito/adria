export function runPage(e,widget,action,resultField='') {
  if(!/^export default function \s*[A-Za-z_][A-Za-z0-9_]{0,39}\s*\(/.test(widget.program.trim()))
    throw Error('Start with export default function Name({ ui, state })')
  if(new TextEncoder().encode(widget.program).length>131072) throw Error('Page source exceeds 131072 UTF-8 bytes.')
  // Keep the first mount's defaults independent of later edits, including nested values.
  const initialState=structuredClone(widget.initialState ?? widget.state ?? {})
  widget={...widget,initialState,state:widget.state ?? structuredClone(initialState)}
  const bytes = new TextEncoder().encode(JSON.stringify({id:widget.id,action,resultField,widgets:[widget]}))
  if(bytes.length>589824) throw Error('Worker request exceeds 576 KiB.')
  const p=e.blood_alloc(bytes.length,16), q=e.blood_alloc(524288,16)
  if(!p||!q) throw Error('Could not allocate page buffers.')
  new Uint8Array(e.memory.buffer,p,bytes.length).set(bytes)
  const size=e.run_page(p,bytes.length,q,524288)
  const text=new TextDecoder().decode(new Uint8Array(e.memory.buffer,q,size))
  e.blood_free(p,bytes.length)
  e.blood_free(q,524288)
  if(!size || text.startsWith('!')) throw Error(text.slice(1)||'Page returned no output.')
  const response=JSON.parse(text)
  const patches=resultField?[response]:response.patches
  if(patches.length!==1 || patches[0].update!==widget.id) throw Error('Preview supports one editable widget.')
  const {update,state,...fields}=patches[0]
  return {...widget,...fields,state:{...widget.state,...state}}
}
