// A file: page cannot fetch neighboring Wasm modules. Bundle the catalog and
// both runtimes once, in the shared preview iframe, for the offline build only.
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'

const read=name=>readFileSync(`docs/assets/live/${name}`)
async function bundle(entry,assets){
  const files=Object.fromEntries(assets.map(name=>[name.split('/').at(-1),read(name).toString('base64')]))
  const {outputFiles}=await build({
    entryPoints:[`docs/assets/live/${entry}.js`],bundle:true,format:'esm',write:false,minify:true,
    banner:{js:`const assets=${JSON.stringify(files)};
      async function fetch(path){
        const data=atob(assets[String(path).split('/').at(-1)])
        const bytes=new Uint8Array(data.length)
        for(let i=0;i<data.length;i++) bytes[i]=data.charCodeAt(i)
        return new Response(bytes)
      }`}
  })
  return outputFiles[0].text
}
const worker=await bundle('evaluate',['worker.wasm','surface.wasm'])
const preview=await bundle('preview',['surface.wasm','ui.wgsl','catalog.json','gallery.json','recipes.json'])
const js=`globalThis.adriaWorkerURL=URL.createObjectURL(new Blob([${JSON.stringify(worker)}],{type:'text/javascript'}));\n${preview}`
const html=read('preview.html').toString().replace('<script type="module" src="./preview.js"></script>',
  ()=>`<script type="module">${js.replaceAll(/<\/script/gi,'<\\/script')}</script>`)
writeFileSync('site/assets/live/preview.html',html)
