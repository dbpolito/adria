import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const module = new WebAssembly.Module(readFileSync(new URL('build/glass.wasm', import.meta.url)))
const open = () => new WebAssembly.Instance(module, {env:{sinf:Math.sin,powf:Math.pow}}).exports

test('fog fades toward the rim and clears its old footprint on move and removal',()=>{
  const g=open()
  function draw(x){
    g.start(240,160,3)
    if(x!==undefined) g.halo(x,80,32,24,1,0,0,.25)
    const ptr=g.paint(240,160)
    return ptr ? new Uint8Array(g.memory.buffer,ptr,240*160*4).slice() : null
  }
  const base=draw(), fog=draw(48)
  const red=x=>(80*240+x)*4
  assert.ok(fog[red(48)]>fog[red(72)] && fog[red(72)]>base[red(72)])
  assert.equal(draw(48),null)
  const moved=draw(192)
  assert.equal(moved[red(48)],base[red(48)])
  assert.ok(moved[red(192)]>base[red(192)])
  assert.deepEqual(draw(),base)
})

test('a theme change refreshes the background and blurred panes without a resize', () => {
  const g=open()
  const paint=theme=>{
    g.start(240,160,theme)
    g.place(40,20,160,120,18,1,0,0,240,160,1)
    const ptr=g.paint(240,160)
    return ptr ? new Uint8Array(g.memory.buffer,ptr,240*160*4).slice() : null
  }
  const galaxy=paint(3)
  assert.equal(paint(3),null)
  const bloody=paint(4)
  const center=(80*240+120)*4
  assert.ok(bloody[center]>bloody[center+2])
  assert.ok(galaxy[center]<galaxy[center+2])
  assert.notDeepEqual(paint(0),galaxy)
  assert.deepEqual(paint(3),galaxy)
})

test('glass reuses static frames and restores clipped overlaps after motion and removal', () => {
  const compositor = open()
  const frame = (g, panes) => {
    g.start(400, 240)
    for (const [x, material, opacity] of panes)
      g.place(x, 45, 110, 92, 18, material, 30, 20, 340, 200, opacity)
    const ptr = g.paint(400, 240)
    return ptr ? new Uint8Array(g.memory.buffer, ptr, 400*240*4).slice() : null
  }
  const background = frame(compositor, [])
  const fixed = [105, 1, 1]
  for (const panes of [[fixed, [12, 3, 1]], [fixed, [70, 3, 1]], [fixed, [70, 3, .4]], [fixed], []]) {
    const current = frame(compositor, panes)
    assert.deepEqual(current, frame(open(), panes))
    assert.equal(frame(compositor, panes), null)
    assert.deepEqual(current.slice(400*80*4, (400*80+30)*4), background.slice(400*80*4, (400*80+30)*4))
    assert.equal(current.every((v,i) => v === background[i]), panes.length === 0)
  }
})
