import {existsSync,readFileSync,globSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {dirname,resolve} from 'node:path'
import {entries} from './catalog.mjs'
import {helpers} from './helpers.mjs'
import {splitPage} from './page-source.mjs'
import pagesConfig from '../docmd.pages.mjs'

const pagesBuild=process.argv.includes('--pages')
const online=pagesBuild?'site-pages':'site-web'
const prefix=pagesBuild?new URL(pagesConfig.url).pathname:'/'
const search = JSON.parse(readFileSync(`${online}/_docmd-search/search-index.json`))
const documents = new Set(Object.values(search.documentIds))
if(!documents.has('components/helpers/')) throw Error('Missing JavaScript helpers in search')
for (const {key} of entries) {
  const path = `components/${key.toLowerCase()}/`
  if (!documents.has(path)) throw Error(`Missing search entry: ${path}`)
}
for (const site of pagesBuild?[online]:['site',online]) {
  const live = `${site}/assets/live`
  const preview = readFileSync(`${live}/preview.html`,'utf8')
  if(site==='site'){
    if(!preview.includes('globalThis.adriaWorkerURL=') || preview.includes('src="./preview.js"'))
      throw Error('Offline playground is not bundled')
  } else {
    for(const file of ['surface.wasm','worker.wasm','ui.wgsl','preview.js','evaluate.js','programs.js','abi.js','host.js','render.js','editor.js','code.js','window.js','trap.js'])
      if(!existsSync(`${live}/${file}`)) throw Error(`Missing live asset: ${file}`)
  }
  const catalog=JSON.parse(readFileSync(`${live}/catalog.json`))
  const gallery=JSON.parse(readFileSync(`${live}/gallery.json`))
  if(!isDeepStrictEqual(gallery,JSON.parse(readFileSync('docs/assets/live/gallery.json'))))
    throw Error(`${site}: stale embedded gallery`)
  const reference=readFileSync(`${site}/components/helpers/index.html`,'utf8')
  for(const key of Object.keys(helpers)){
    if(!reference.includes(`id="javascript-helpers-${key.toLowerCase()}"`)) throw Error(`${site}: missing helper ${key}`)
  }
  // Each gallery component has its own page; SDK helpers share one reference.
  if(globSync(`${site}/components/*/index.html`).length!==entries.length+1 ||
     Object.keys(catalog).length!==entries.length) throw Error(`${site}: unexpected component count`)
  for(const {key} of entries){
    const slug=key.toLowerCase()
    const page=readFileSync(`${site}/components/${slug}/index.html`,'utf8')
    const {program,defaults:state}=splitPage(readFileSync(`${site}/assets/pages/${slug}.js`,'utf8'))
    if(!isDeepStrictEqual(state,catalog[slug]?.widgets[0].state))
      throw Error(`${site}: initial state differs from the playground for ${key}`)
    if(!page.includes(`src="../../assets/live/preview.html?${slug}"`) ||
       catalog[slug]?.widgets[0].program!==program)
      throw Error(`${site}: missing or stale playground: ${key}`)
  }
  const pages = globSync(`${site}/**/index.html`)
  for(const page of pages) {
    const html = readFileSync(page,'utf8')
    for(const [,url,anchor] of html.matchAll(/(?:href|src)="([^"?#]+)(?:\?[^"#]*)?(?:#([^"]+))?"/g)) {
      if(url.includes(':') || url.startsWith('//')) continue
      if(pagesBuild && url.startsWith('/') && !url.startsWith(prefix))
        throw Error(`${page}: link outside the GitHub Pages project: ${url}`)
      const path = site===online && url.startsWith('/') ? resolve(site,url.slice(prefix.length)) : resolve(dirname(page),url)
      if(!existsSync(path)) throw Error(`${page}: broken link ${url}`)
      if(anchor) {
        const target=url.endsWith('/')?resolve(path,'index.html'):path
        if(!readFileSync(target,'utf8').includes(`id="${decodeURIComponent(anchor)}"`))
          throw Error(`${page}: missing heading ${url}#${anchor}`)
      }
    }
  }
  console.log(`${site}: checked local links in ${pages.length} pages`)
}
