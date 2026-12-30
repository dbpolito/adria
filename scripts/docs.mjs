import {entries} from './catalog.mjs'
import {helperCards} from './guide.mjs'
import {pageSource,splitPage} from './page-source.mjs'
import {modifierHelp} from './modifier-help.js'
import {components,change,submit,modifiers} from './primitives.js'
import {gallerySources} from './gallery-sources.mjs'
import {writeShowcase} from './showcase-page.mjs'
import {formatScript} from '../web/format.mjs'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'

const read = path => readFileSync(path,'utf8')
const write = (path,text) => writeFileSync(`docs/${path}`,text)
const json = value => JSON.stringify(value,null,2)
const code = value => '```json\n'+json(value)+'\n```'
const heights = {
  section:150,card:230,scroll:180,stack:240,split:250,sticky:235,
  text:180,markdown:148,list:158,sidebar:155,accordion:310,callout:420,
  dialog:364,drawer:364,contextMenu:364,popover:364,hoverCard:180,badge:170,dropdown:230,buttonGroup:230,
  input:260,number:146,calendar:300,select:320,radio:170,combo:222,
  command:222,multiSelect:164,transfer:165,reorder:180,datePicker:390,dateTimePicker:450,dateRange:420,monthPicker:330,timePicker:155,
  table:380,virtualList:212,sheet:196,kanban:458,jsonViewer:308,console:232,
  sparkline:96,progress:96,chart:268
}
const catalog={}
function playground(slug,key,height,base='../..'){
  const lines=catalog[slug]?.widgets[0].program.split('\n').length ?? 18
  const editor=Math.max(220,Math.min(410,lines*22+36))
  return `<iframe title="Interactive ${key} playground" src="${base}/assets/live/preview.html?${slug}" loading="lazy" style="display:block;width:100%;height:${height+editor+110}px;border:0;border-radius:12px"></iframe>`
}
for (const dir of ['components','assets/scenes','assets/live','assets/pages'])
  mkdirSync(`docs/${dir}`,{recursive:true})
const sections = Object.groupBy(entries,e=>e.section)
const keys = new Set(entries.map(e=>e.key))
if(keys.size!==entries.length) throw Error('Duplicate component')
for(const key of components) if(!keys.has(key)) throw Error(`Missing ${key}`)
for(const key of keys) if(!components.includes(key)) throw Error(`Unknown component ${key}`)
const nav = [
  {title:'Start here',path:'/'},{title:'PsychoScript',path:'/scripting'},{title:'Visual gallery',path:'/gallery'},
  {title:'Recipes and templates',path:'/recipes'},
  {title:'State and actions',path:'/actions'},{title:'Snapshot schema',path:'/schema'},
  {title:'Data sources',path:'/data'},{title:'Development',path:'/development'},
  {title:`Components (${keys.size})`,path:'/components'}
]
let index = `# Component reference

Each page runs an editable PsychoScript example in Blood WebAssembly. Chain modifiers after a component, as in \`ui.text("Revenue").size("title").color("mint")\`. Type a dot after a call to see available modifiers. Containers accept children as separate arguments or a single array. Try the [live gallery](../gallery.md) to switch examples.

## Common patterns

| Need | Use |
| --- | --- |
| Heading, caption or metric | [text](text.md) with \`.size("title")\`, \`.size("small")\` or \`.size("display")\` |
| Search | [input](input.md) and a table sharing a query field |
| Units and validation feedback | [number](number.md) with \`.suffix("seats")\`, \`.description(…)\` and \`.error(…)\` |
| Toolbar | [row](row.md) with optional \`.minWidth(…)\` |
| Connected actions | [buttonGroup](buttongroup.md) |
| Form or panel | [card](card.md) with inputs and actions |
| Tags, steps or breadcrumbs | [list](list.md) with \`.style("chips")\` and \`.bind(…)\` |
| Vertical tabs | [sidebar](sidebar.md) |
| Collapsible tree | Nested [accordions](accordion.md) |
| Action menu | [dropdown](dropdown.md) with buttons |
| Searchable choices | [select](select.md) with strings or labeled groups |
| Schedule an event | [dateTimePicker](datetimepicker.md) for a local date and time |
| Custom floating content | [popover](popover.md) with child nodes |
| Empty collection with a next action | [ui.emptyState](card.md) with a title, description and buttons |
| Warnings or messages | [callout](callout.md) with a tone and optional label |
`
const link = key=>`[${key}](${key.toLowerCase()}.md)`
let gallery = `# Visual gallery

Choose a component or use the arrows to step through the catalog. Compare **Initial** and **State**, or copy the selected script. **Edit example** opens a separate playground. Return to the gallery to discard local edits.

Run \`./adria --gallery\` from the project directory to browse these examples in the native app.

${playground('browse','component gallery',522,'..')}
`
for(const [title,group] of Object.entries(sections)){
  gallery+=`\n## ${title}\n`
  gallery+=`\n${group.map(({key})=>`[${key}](components/${key.toLowerCase()}.md)`).join(' · ')}\n`
  index+=`\n## ${title}\n\n${group.map(e=>link(e.key)).join(' · ')}\n`
  nav.push({title,collapsible:true,collapsed:true,children:group.map(({key})=>({title:key,path:'/components/'+key.toLowerCase()}))})
}
const helpers=helperCards()
index+=`\n## JavaScript helpers\n\nThese helpers compose native components. [Browse all helper examples](helpers.md).\n\n`+
  helpers.map(({key})=>`[${key}](helpers.md#javascript-helpers-${key.toLowerCase()})`).join(' · ')+'\n'
nav.push({title:'JavaScript helpers',path:'/components/helpers'})
let helperDoc=`# JavaScript helpers

These examples are also available through \`adria guide ui.NAME\` and MCP \`describe_component\`.
See [the layout guide](../scripting.md#psychoscript-page-functions-reusable-layouts-scrollable-panels-and-sortable-lists) for how to combine scrolling and drag-and-drop.
`
for(const {key,signature,behavior,source,modifiers} of helpers){
  helperDoc+=`\n## ${key}\n\n\`${signature}\`\n\n${behavior}\n\n`
  if(modifiers.length) helperDoc+='Methods: '+modifiers.map(m=>'`'+m.signature+'`').join(', ')+'.\n\n'
  helperDoc+='```js\n'+source.trim()+'\n```\n'
}
write('components/helpers.md',helperDoc)
write('components/index.md',index)
write('gallery.md',gallery)
// Page exports are runnable PsychoScript: minification changes their IDs.
writeFileSync('docmd.config.json',json({title:'Adria',favicon:'assets/brand/Adria-Mark.svg',
  logo:{light:'assets/brand/Adria-Light.svg',dark:'assets/brand/Adria-Logo.svg',height:'60px'},
  minify:false,navigation:nav,plugins:{search:{}},theme:{appearance:'dark'}})+'\n')
const names = keys => keys.map(key=>'`'+key+'`').join(', ')
function modifierTable(key) {
  const rows=modifiers[key].map(name=>{
    const [argument,description]=modifierHelp(key,name)
    return `| \`.${name}(${argument})\` | ${description} |`
  })
  return ['| Method | Behavior |','| --- | --- |',...rows].join('\n')
}
function eventNotes(key) {
  const notes = []
  if(change.includes(key)) notes.push('Accepts one `onChange` action.')
  if(submit.includes(key)) notes.push(notes.length ? 'Also accepts one `onSubmit` action.' : 'Accepts one `onSubmit` action.')
  return notes.length ? '\n'+notes.join(' ')+'\n' : ''
}
const validate = process.argv.includes('--validate')
const demos = await gallerySources()
await writeShowcase(demos)
const showcase=execFileSync('./adria',['--compile-page','examples/showcase.js','examples/report.js'],{encoding:'utf8'})
write('assets/live/gallery.json',showcase)
write('assets/pages/report.js',read('examples/report.js'))
for(const entry of entries){
  const {key,section,schema,behavior} = entry
  const {source,initialState:initial} = demos[key]
  const slug = key.toLowerCase()
  const page = `assets/pages/${slug}.js`
  const files = ['docs/'+page]
  if(key==='link') files.push('docs/assets/pages/report.js')
  write(page,pageSource(source,initial))
  // The initial preview and downloadable snapshot come from the actual page,
  // including its handlers and any companion page, before the Wasm worker starts.
  const {widgets}=JSON.parse(execFileSync('./adria',['--compile-page',...files]))
  const [widget]=widgets
  if(widget.id!==slug) throw Error(`Unexpected demo ID for ${key}: ${widget.id}`)
  widget.title=key
  widget.state ??= {}
  const {state,detail}=widget
  const path = `assets/scenes/${slug}.json`
  const height = heights[key] ?? ({Charts:288,Graphics:284,'Native panels':164}[section] ?? 144)
  catalog[slug]={section,height,widgets}
  write(path,json({title:'Reference',widgets})+'\n')
  if(validate) execFileSync('./adria',['--validate','docs/'+path],{stdio:'pipe'})
  write(`components/${slug}.md`,`---
title: ${key}
---
# ${key}

${behavior}

${playground(slug,key,height)}

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.
${section==='Native panels'?'\nThe browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.\n':''}${['symbol','iconButton','table'].includes(key)?'\nLucide icons use the same vector paths on desktop and web. The browser uses text glyphs for legacy system symbols.\n':''}
## Run in Adria

\`\`\`sh
./adria --page ${files.join(' ')}
\`\`\`

## Modifiers

Type a dot after \`ui.${key}(…)\` in the editor for suggestions.

${modifierTable(key)}

## Snapshot schema

**${key}** · ${schema}
${eventNotes(key)}
${Object.keys(state).length?`### Widget state\n\n${code(state)}\n\n`:''}### Detail

${code(detail)}

[Page source](/${page}) · [Native fixture](/${path}) · [Shared properties](../schema.md) · [Actions](../actions.md) · [${section} and all components](index.md)
`)
}
write('assets/live/catalog.json',JSON.stringify(catalog)+'\n')
const recipes={}
let guide=read('scripts/recipes.md')
for(const [id,height] of Object.entries({controls:960,billing:560,directory:370,onboarding:360,crm:630,planner:580,insights:710})){
  const file=`examples/${id}.js`
  const {widgets}=JSON.parse(execFileSync('./adria',['--compile-page',file]))
  recipes[id]={height,widgets}
  write(`assets/pages/${id}.js`,pageSource(widgets[0].program,splitPage(read(file)).defaults))
  guide=guide.replace(`<!-- ${id} -->`,()=>`${playground('recipe='+id,id,height,'..')}

[${id}.js](/assets/pages/${id}.js)`)
}
write('assets/live/recipes.json',JSON.stringify(recipes)+'\n')
write('recipes.md',guide)
let app=read('APPLICATIONS.md')
for(const [block,source] of app.matchAll(/^```js\n([\s\S]*?)^```/gm)){
  const {program,defaults}=splitPage(source)
  const {text}=await formatScript(program)
  app=app.replace(block,()=>`\`\`\`js\n${pageSource(text,defaults)}\`\`\``)
}
const overview=read('GUIDE.md')
// Compile complete guide examples as well as the generated component pages.
if(validate){
  const dir=mkdtempSync(join(tmpdir(),'adria-guides-'))
  try {
    for(const guide of [read('README.md'),overview,app,read('docs/index.md')]){
      const modules=new Set()
      for(const [,folder,name,source] of guide.matchAll(/^`((?:\w+\/)?(?:migrations|pages))\/(\w+)\.js`\s+```js\n([\s\S]*?)^```/gm)){
        mkdirSync(join(dir,folder),{recursive:true})
        writeFileSync(join(dir,folder,`${name}.js`),source)
        modules.add(source)
      }
      for(const [,source,name] of guide.matchAll(/^```js\n((?:import [^\n]+\n\s*)*export default function (\w+)\([\s\S]*?)^```/gm)){
        if(modules.has(source)) continue
        const file=join(dir,`${name.toLowerCase()}.js`)
        writeFileSync(file,source)
        execFileSync('./adria',['--compile-page',file],{stdio:'pipe'})
      }
    }
  } finally {
    rmSync(dir,{recursive:true,force:true})
  }
}
write('scripting.md',`# PsychoScript

Click the button and watch **Live values** in **State**. Set \`clicks\` to 10 in **Initial JSON**, then press **Run**. **Reset** restores the original script and state.

${playground('button','button',catalog.button.height,'..')}

`+app.slice(app.indexOf('## Custom components'),app.indexOf('## Additional component reference'))
  .replace('GUIDE.md#updates-and-bounds','schema.md')
  .replace(/\[([^\]]+)\]\(((?:scripts|tools)\/[^)]+|kitmodel\/primitives.blood)\)/g,'$1 (`$2`)').trimEnd()+'\n')
write('data.md','# Data sources\n\n'+overview.split('## Integrate a local data source\n')[1].split('## Native snapshot format')[0]+'\n## HTTP data producer\n'+app.split('### HTTP data producer')[1])
const clickNotes = app.slice(app.indexOf('Use `ui.badge("Beta").onHover'),app.indexOf('### Records, planning')).split(/^.*`onSubmit`/m)[0]
write('actions.md',`# State and actions

Open **State** and drag the slider. Its binding updates as you move.

${playground('slider','slider',catalog.slider.height,'..')}

For a PsychoScript callback, use [\`notify("Saved")\`](scripting.md#psychoscript-custom-components-notifications).
The JSON actions below are for snapshots.
`+overview.split('### State and actions')[1].split('Run `blood test`')[0].replace('### Updates','## Updates').replace('Button `onClick` takes one action','Button `onClick` accepts actions such as')+
  '\n## Event order\n\n'+clickNotes+
  `\n${names(change)} accept one \`onChange\` action. The slider fires it on release.\n`+
  `${names(submit)} accept one \`onSubmit\` action (Return).\n`+
  '\nUse `{"script":"save"}` to invoke a [PsychoScript handler](scripting.md). A script receives the updated state.\n')
console.log(`${keys.size} components, ${helpers.length} JavaScript helpers, ${Object.keys(sections).length} gallery sections`)
