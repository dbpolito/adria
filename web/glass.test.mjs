import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const module = new WebAssembly.Module(readFileSync(new URL('build/glass.wasm', import.meta.url)))
const open = () => new WebAssembly.Instance(module, {env:{sinf:Math.sin}}).exports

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
