import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'

// A fixed asset table keeps the HTTP handler independent of the current
// directory and avoids serving arbitrary files from the workspace.
const assets=['host.js','window.js','editor.js','render.js','abi.js','trap.js','ui.wgsl','surface.wasm','attachment.js','LICENSE.txt','LUCIDE.txt']
let header=''
for(const name of [...assets,'connected.js','index.html','Adria-Mark.svg','Adria-Logo.svg','adria-256.png']){
  const source=name==='index.html' ? readFileSync('web/demo/index.html','utf8')
    .replace('Examples · Adria','Adria').replace('src="demo.js"','src="connected.js"')
    : name.endsWith('.svg') ? readFileSync(`docs/assets/brand/${name}`)
    : name.endsWith('.png') ? readFileSync(`deploy/${name}`)
    : name==='connected.js' ? readFileSync('web/connected.js','utf8')
      .replace('/* Kit host styles */',()=>readFileSync('kit/host.css','utf8'))
    : readFileSync(`docs/assets/live/${name}`)
  const data=gzipSync(source,{level:9})
  header+=`if(len==${name.length+1} && !memcmp(path,"/${name}",len)) {
    static const uint8_t bytes[]={
${data.toString('hex').match(/.{1,128}/g).map(line=>line.replace(/../g,'0x$&,')).join('\n')}
    };
    if(cap>=sizeof bytes) memcpy(out,bytes,sizeof bytes);
    return sizeof bytes;
}\n`
}
mkdirSync('.adria-build',{recursive:true})
writeFileSync('.adria-build/web.h',header)
