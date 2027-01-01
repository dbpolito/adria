// Process launch through completed JSON output, including native worker startup.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {app} from './native.mjs'

const binary=resolve(process.argv[2]||app)
const runs=Number(process.argv[3]||7)
assert.ok(Number.isSafeInteger(runs)&&runs>0)
const dir=mkdtempSync(join(tmpdir(),'adria-native-bench-'))
const workspace=join(dir,'workspace')
function run(...args){
  return execFileSync(binary,args,{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024,
    env:{...process.env,HOME:dir,USERPROFILE:dir,XDG_CONFIG_HOME:dir}})
}
try {
  run('--init-examples',workspace)
  for(const [name,...args] of [
    ['counter','--compile-page','examples/counter.js'],
    ['crm','--compile-page','examples/crm.js'],
    ['showcase','--compile-demo'],
    ['reopen','--compile-workspace',workspace],
  ]){
    const times=[]
    for(let i=0;i<=runs;i++){
      const start=performance.now()
      const result=run(...args)
      const elapsed=performance.now()-start
      const scene=JSON.parse(result)
      const widgets=(scene.workspace??scene).widgets
      assert.ok(widgets.some(w=>w.id===(name==='counter'?'counter':'crm')))
      if(i) times.push(Math.round(elapsed*10)/10)
    }
    const median=times.toSorted((a,b)=>a-b)[Math.floor(runs/2)]
    console.log(JSON.stringify({name,medianMs:median,samplesMs:times}))
  }
} finally { rmSync(dir,{recursive:true,force:true}) }
