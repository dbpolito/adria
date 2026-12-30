import {test} from 'node:test'
import assert from 'node:assert/strict'
import {adria} from '../api/client.ts'
import {launchKool} from './kool-fixture.mjs'

test('Genesis saves Kool costs and the reopened app refreshes without a second prompt',{timeout:30000},async t=>{
  const kool=await launchKool(t)
  const prompts=await kool.prompts()
  assert.equal(prompts.length,1)
  assert.match(JSON.stringify(prompts[0]),/project cost dashboard/)
  const before=await kool.client.workspace()
  const [widget]=before.connected.widgets
  assert.equal(widget.id,kool.id)
  assert.match(JSON.stringify(widget.detail),/Atlas/)
  assert.match(JSON.stringify(widget.detail),/\$125\.00/)
  assert.ok(kool.reads>0)
  const reads=kool.reads
  kool.setCents(27899)
  await kool.reopen()
  const {link}=kool
  const {token}=await adria(link.origin,link.hash.slice(1)).redeem({})
  const client=adria(link.origin,token)
  const saved=await client.workspace()
  assert.equal(saved.revision,before.revision)
  assert.match(JSON.stringify(saved.connected.widgets[0].detail),/\$278\.99/)
  assert.ok(kool.reads>reads)
  const reopenedReads=kool.reads
  kool.setCents(31105)
  const clicked=await client.action({revision:saved.revision,id:kool.id,action:'onClick:refresh'})
  // The connected client schedules a mount to finish pending query loads.
  assert.ok(clicked.refresh?.[kool.id]>0,JSON.stringify(clicked.refresh))
  const refreshed=await client.action({revision:clicked.revision,id:kool.id,action:'mount'})
  assert.ok(kool.reads>reopenedReads)
  const detail=JSON.stringify(refreshed.connected.widgets[0].detail)
  assert.match(detail,/\$311\.05/)
  assert.doesNotMatch(detail,/\$278\.99/)
  assert.deepEqual(await kool.prompts(),prompts)
})
