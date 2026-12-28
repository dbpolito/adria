import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs'

mkdirSync('site-demo',{recursive:true})
for(const name of ['Adria-Mark.svg','Adria-Logo.svg']) copyFileSync(`docs/assets/brand/${name}`,`site-demo/${name}`)
copyFileSync('deploy/adria-256.png','site-demo/adria-256.png')
copyFileSync('docs/assets/live/LUCIDE.txt','site-demo/LUCIDE.txt')
writeFileSync('site-demo/workspace.json',execFileSync('./adria',['--compile-demo']))
for(const name of ['index.html','demo.js']) copyFileSync(`web/demo/${name}`,`site-demo/${name}`)
for(const name of ['host.js','window.js','editor.js','render.js','abi.js','trap.js','evaluate.js','programs.js','attachment.js','ui.wgsl','surface.wasm','worker.wasm','LICENSE.txt']){
  copyFileSync(`docs/assets/live/${name}`,`site-demo/${name}`)
}
