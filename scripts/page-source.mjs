// Match split_page in app/modules.blood. Never evaluate application code.
const marker='\nexport const defaults'

export function splitPage(text) {
  const source=text.replaceAll('\r\n','\n').trim()
  const at=source.indexOf(marker)
  if(at<0) return {program:source,defaults:{}}
  const assignment=source.slice(at+marker.length).trim()
  if(!assignment.startsWith('=')) throw Error('Expected export const defaults = { ... }')
  const defaults=JSON.parse(assignment.slice(1).trim().replace(/;$/,''))
  if(!defaults || Array.isArray(defaults) || typeof defaults!=='object') throw Error('Expected a defaults object')
  return {program:source.slice(0,at).trim(),defaults}
}

export function pageSource(program,defaults={}) {
  const suffix=Object.keys(defaults).length?'\n'+marker+' = '+JSON.stringify(defaults,null,2):''
  return program.trimEnd()+suffix+'\n'
}
