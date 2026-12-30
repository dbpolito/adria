import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createInterface} from 'node:readline'
import {setTimeout as delay} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import {adria} from '../api/client.ts'
import {app} from './native.mjs'

test('Genesis agent diagnoses a failed binding, repairs the page and reports the same workflow rerun',{timeout:30000},async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-verification-'))
  const root=join(dir,'Test.workspace'),trace=join(dir,'trace.json')
  const env={...process.env,HOME:dir,USERPROFILE:dir,ADRIA_CREDENTIAL_STORE:'sqlite'}
  const provider=fileURLToPath(new URL('./fixtures/verification/provider.mjs',import.meta.url))
  let child
  t.after(async()=>{
    if(child && child.exitCode===null && child.signalCode===null){
      const done=once(child,'exit')
      child.kill()
      await done
    }
    await rm(dir,{recursive:true,force:true,maxRetries:5})
  })
  await mkdir(join(dir,'.adria'))
  await writeFile(join(dir,'.adria','agents.json'),JSON.stringify({Verification:[process.execPath,provider,trace]}))
  await writeFile(join(dir,'.adria','selected-agent'),'Verification')
  execFileSync(app,['--init-workspace',root],{env})
  child=spawn(app,['serve','--workspace',root,'--port','0'],{env,stdio:['ignore','pipe','inherit']})
  const {value}=await createInterface({input:child.stdout})[Symbol.asyncIterator]().next()
  const link=new URL(value)
  const {token}=await adria(link.origin,link.hash.slice(1)).redeem({})
  const client=adria(link.origin,token)
  const {revision}=await client.workspace()
  const prompt='Create a notes page. Sample fills the draft and Save stores one note and clears the draft. Verify both actions.'
  await client.prompt({revision,agent:'Verification',prompt})
  let session=await client.session()
  while(session.busy){
    await delay(25,undefined,{signal:t.signal})
    session=await client.session()
  }
  const report=session.messages.findLast(m=>m.role==='Assistant')?.text
  assert.match(report,/Step 2 failed: Save left the draft populated/,JSON.stringify(session))
  assert.match(report,/Passed 2\/2 steps on rerun: Sample filled the draft, Save inserted one note and cleared the draft/)
  assert.match(report,/Unverified: persistence after restart and visual layout/)

  const {prompt:received,calls}=JSON.parse(await readFile(trace,'utf8'))
  const instructions=received.map(block=>block.text).join('\n')
  assert.ok(instructions.includes(prompt))
  assert.match(instructions,/get_guide/)
  const loop=calls.slice(calls.findIndex(c=>c.name==='test_workflow'))
  assert.deepEqual(loop.map(c=>c.name),['test_workflow','simulate_action','edit_file','test_workflow','render_app'])
  const [failed,diagnosis,repair,rerun]=loop
  assert.match(failed.error,/step 2.*binding mismatch for draft/i)
  assert.equal(failed.input.steps[1].expectState.draft,'')
  assert.equal(diagnosis.state.draft,'Example')
  assert.equal(repair.input.id,failed.input.id)
  assert.deepEqual(rerun.input,failed.input)
  assert.equal(rerun.completed,2)
  assert.equal(rerun.state.draft,'')

  // Neither simulation should leave drafts or rows in the live workspace.
  const {connected}=await client.workspace()
  const notes=connected.widgets.find(w=>w.id===failed.input.id)
  assert.equal(notes.state.draft,'')
  assert.equal(notes.detail.column.at(-1).text,'Notes: 0')
})
