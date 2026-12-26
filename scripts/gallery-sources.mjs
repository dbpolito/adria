import {entries} from './catalog.mjs'
import {containers} from './modifiers.js'
import {formatScript} from '../web/format.mjs'

function renderNode(node){
  const [key,...rest] = Object.keys(node)
  const value = node[key]
  const payload = containers.includes(key) ? value.map(renderNode).join(',') : JSON.stringify(value)
  const chain = rest.map(k=>{
    const arg = ['primary','secondary'].includes(k) && node[k]?.button ? renderNode(node[k]) : JSON.stringify(node[k])
    return `.${k}(${arg})`
  }).join('')
  return `ui.${key}(${payload})${chain}`
}

// Embed the same expression in the native gallery and the standalone program.
export async function gallerySources(){
  const sources = {}
  for(const {key,state:initialState,detail,view=renderNode(detail)} of entries){
    const name = key[0].toUpperCase()+key.slice(1)
    const {text:source} = await formatScript(`export default function ${name}({ ui, state }) {
      return ${view}
    }`)
    sources[key] = {source,initialState,fields:Object.keys(initialState),view}
  }
  return sources
}
