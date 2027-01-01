import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openWindow} from '../docs/assets/live/window.js'
import {EV} from '../docs/assets/live/abi.js'
import {runPage} from '../docs/assets/live/programs.js'

const read=name=>readFileSync(`docs/assets/live/${name}`)
const gallery=JSON.parse(readFileSync('examples/gallery-sources.json'))
const scene=JSON.parse(read('gallery.json'))
const worker=new WebAssembly.Module(read('worker.wasm'))

async function openGallery(t,width=900){
  const w=await openWindow(read('surface.wasm'),width,800,true)
  t.after(()=>w.close())
  let now=0,frame
  const load=(board,part='Script')=>{
    w.scene(JSON.stringify({gallery,scene:board,part}),false)
    frame=w.step(++now)
  }
  const find=text=>{
    const run=frame.runs.find(r=>r.text===text)
    assert.ok(run,`Missing ${text}`)
    return run
  }
  const click=text=>{
    const {x,y,w:width,h}=find(text)
    const point=[0,(x+width/2)*16,(y+h/2)*16]
    w.step(++now,EV.down,...point)
    frame=w.step(++now,EV.up,...point)
    return frame.snapshot
  }
  const e=new WebAssembly.Instance(worker).exports
  e.__wasm_call_ctors?.()
  let page=scene.widgets[0]
  const update=({state,action,resultField,galleryPart})=>{
    assert.ok(action)
    page=runPage(e,{...page,state},action,resultField)
    load({...scene,widgets:[page,...scene.widgets.slice(1)]},galleryPart)
    return frame.snapshot
  }
  load(scene)
  return {find,click,update,get frame(){return frame}}
}

test('gallery picker groups examples and navigates through the worker',async t=>{
  const ui=await openGallery(t)
  ui.find('Components')
  ui.find('Layout')
  ui.find('Product')
  assert.equal(ui.frame.snapshot.galleryPart,'Script')
  assert.equal(ui.click('Copy').copySource,gallery.column.source)
  ui.click('column')
  assert.ok(ui.frame.runs.filter(r=>r.text==='Layout').length>=2)
  const pick=ui.click('row')
  assert.equal(pick.state.exampleIndex,1)
  assert.equal(ui.update(pick).state.component,'row')
  ui.find('Save')
  assert.equal(ui.click('Copy').copySource,gallery.row.source)
})

test('gallery picker opens at the selected example in the last group',async t=>{
  const ui=await openGallery(t,360)
  const menu=scene.widgets[0].detail.column[0].row[0]
  const options=menu.options.flatMap(group=>group.options)
  const exampleIndex=options.length-1
  ui.update({...ui.frame.snapshot,action:menu.onChange.script,
    state:{...ui.frame.snapshot.state,exampleIndex}})
  ui.click(options[exampleIndex])
  const pick=ui.click(options[exampleIndex-1])
  assert.equal(pick.state.exampleIndex,exampleIndex-1)
})

test('gallery copies the selected script, initial values and live state',async t=>{
  const ui=await openGallery(t)
  const menu=scene.widgets[0].detail.column[0].row[0]
  const exampleIndex=menu.options.flatMap(group=>group.options).indexOf('button')
  ui.update({...ui.frame.snapshot,action:menu.onChange.script,
    state:{...ui.frame.snapshot.state,exampleIndex}})
  assert.equal(ui.click('State').galleryPart,'State')
  const click=ui.click('Clicks: 0')
  assert.equal(click.action,'onClick:count')
  assert.equal(ui.update(click).galleryPart,'State')
  ui.find('Clicks: 1')
  assert.deepEqual(JSON.parse(ui.click('Copy').copySource),{clicks:1})
  assert.equal(ui.click('Initial').galleryPart,'Initial')
  assert.deepEqual(JSON.parse(ui.click('Copy').copySource),{clicks:0})
  assert.equal(ui.click('Script').galleryPart,'Script')
  assert.equal(ui.click('Copy').copySource,gallery.button.source)
})

test('narrow gallery keeps preview and inspector controls in view',async t=>{
  const ui=await openGallery(t,360)
  for(const text of ['Components','column','Reset','Product','Script','Initial','State','Copy']){
    const {x,y,w,h}=ui.find(text)
    assert.ok(x>=0 && x+w<=360 && y>=0 && y+h<=800,text)
  }
  ui.click('State')
  assert.deepEqual(JSON.parse(ui.click('Copy').copySource),{})
})

test('gallery reserves the browser font advances for headings, Copy and highlighted code',async t=>{
  const ui=await openGallery(t)
  // Text content survives even if Canvas clips it at the end of each run.
  // Chromium measures these labels at 129.04 and 31.42 CSS pixels on macOS.
  assert.ok(ui.find('Components').w>=130)
  assert.ok(ui.find('Copy').w>=32)
  const checkTokens=()=>{
    const tokens=ui.frame.runs.filter(r=>r.face===4 && r.size===13)
    assert.ok(tokens.some(r=>r.text==='function'))
    for(const {text,w} of tokens){
      assert.ok(w>=Array.from(text).length*8,`clipped ${JSON.stringify(text)} (${w}px)`)
    }
  }
  checkTokens()
  const menu=scene.widgets[0].detail.column[0].row[0]
  const exampleIndex=menu.options.flatMap(group=>group.options).indexOf('tabs')
  ui.update({...ui.frame.snapshot,action:menu.onChange.script,
    state:{...ui.frame.snapshot.state,exampleIndex}})
  ui.find('options')
  checkTokens()
})
