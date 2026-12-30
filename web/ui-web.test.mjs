import {test} from 'node:test'
import assert from 'node:assert/strict'
import {adaptBrowserModule} from './ui-web.mjs'

test('ui.web adapter rejects absent and ambiguous upstream hooks',()=>{
  for (const [name,anchor] of [
    ['window','        slotId: d.getUint32(SURFACE.slotId, true),'],
    ['host','  function dispatchScroll(movePt, sx, sy) {'],
    ['render','      ink.fillText(text, tx, cy)'],
  ]) {
    for (const code of ['',anchor+'\n'+anchor]) {
      assert.throws(()=>adaptBrowserModule(name,code,''),error=>
        error.message===`Unexpected ui.web ${name} version: ${anchor}`)
    }
  }
  for (const name of ['abi','editor','trap']) {
    assert.equal(adaptBrowserModule(name,'source','glass'),'source')
  }
})
