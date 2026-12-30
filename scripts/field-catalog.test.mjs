import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {app,run} from './native.mjs'
import {integerControls,range} from './field-catalog.js'
import {rangeSource,defaultsFile} from './range-defaults.mjs'
import {gallerySources} from './gallery-sources.mjs'
import {change,modifiers} from './primitives.js'

test('generated Kit range defaults and every embedded gallery program match the catalog',async()=>{
  assert.equal(readFileSync(defaultsFile,'utf8').replaceAll('\r\n','\n'),rangeSource,'Run node scripts/range-defaults.mjs')
  const gallery=JSON.parse(readFileSync(new URL('../examples/gallery-sources.json',import.meta.url)))
  const sources=await gallerySources()
  assert.deepEqual(gallery,Object.fromEntries(Object.entries(sources).map(([key,{source,fields}])=>[key,{source,fields}])))
})

test('integer binding, editor methods and automatic refresh agree with Kit',async()=>{
  const sources=await gallerySources()
  for(const [key,{events,properties,value}] of Object.entries(integerControls)){
    const {source:program}=sources[key]
    const id='fixture',state={value}
    const request={id,action:'mount',widgets:[{id,program,state,initialState:state}]}
    const {detail}=JSON.parse(await run(request)).patches[0]
    assert.equal(detail[key],'value',key)
    for(const property of properties) assert.ok(modifiers[key].includes(property),`${key}.${property}`)
    assert.equal(change.includes(key),!!events.onChange,key)
    assert.equal(detail.onChange?.script,events.onChange?.reactive?'mount':undefined,key)
  }
})

test('native range parser accepts catalog endpoints and rejects malformed bounds',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-ranges-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=join(dir,'board.json')
  const {min:{default:min},max:{default:max},step:{default:step}}=range
  for(const [key,{properties}] of Object.entries(integerControls)){
    if(!properties.includes('step')) continue
    const check=props=>{
      const widget={id:'example',title:'Example',position:[0,0,0.5],preview:{text:'Example'},
        state:{value:1},detail:{[key]:'value',...props}}
      writeFileSync(file,JSON.stringify({title:'Test',widgets:[widget]}))
      return execFileSync(app,['--validate',file],{stdio:'pipe'})
    }
    check({min,max,step})
    for(const props of [{min:min-1},{min:max},{max:max+1},{step:step-1},{step:max+1}]) assert.throws(()=>check(props))
  }
})
