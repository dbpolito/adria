import test from 'node:test'
import assert from 'node:assert/strict'
import {globSync,readFileSync} from 'node:fs'

test('workspace and SDK actions use Kit frames and workspace theme',()=>{
  const violations=[]
  for(const file of globSync(['app/*.blood','kit/*.blood'])){
    if(file.endsWith('_tests.blood')) continue
    const source=readFileSync(file,'utf8')
    for(const [index,line] of source.split('\n').entries()){
      if(/^\s*\/\//.test(line)) continue
      if(/\bv\.button(?:_styled|_box)?\s*\(/.test(line) ||
        (file.startsWith('app/') && /\bhover_(?:bg|border)\s*:/.test(line)) ||
        (file==='app/mcp_panel.blood' && /kit\.(?:Theme\s*\{|INK\b|MUTED\b)/.test(line)))
        violations.push(`${file}:${index+1} ${line.trim()}`)
    }
  }
  assert.deepEqual(violations,[])
})
