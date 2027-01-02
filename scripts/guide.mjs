import {entries,constructorArgument} from "./catalog.mjs"
import {components, containers, modifiers, pageModifiers} from "./primitives.js"
import {modifierHelp} from "./modifier-help.js"
import {pageSource} from "./page-source.mjs"
import {helperModifiers} from "./modifiers.js"
import {helpers} from "./helpers.mjs"

// IDs are public. Display headings may change independently of saved tool calls.
const sections = [
  ["start", "Start with a page", "Entry files, app IDs and mounting order"],
  ["fluent", "Fluent syntax", "Builders, children, defaults and callbacks"],
  ["notifications", "Notifications", "Send in-app and optional desktop messages from actions or query loaders"],
  ["state", "Page functions", "Live values, reactive controls, stable keys and cross-page updates"],
  ["pages", "Linked page files", "Imports, routes, breadcrumbs and back navigation"],
  ["database", "Application tables", "SQLite migrations, table definitions, queries and mutations"],
  ["integrations", "Connected pages (desktop)", "MCP and REST grants, queries, OAuth and confirmed writes"],
  ["inputs", "Separate page inputs", "State files, schemas and Kanban data"],
  ["workspace", "Restoring a workspace", "Loading saved apps and preserving state"],
  ["preview", "Custom preview", "Compact, preview and detail views on the canvas"],
  ["actions", "Native action protocol", "Snapshot actions and validated updates"],
  ["patterns", "Common patterns", "Filtering a table from a search field"],
  ["forms", "Field feedback", "Responsive form grids, validation, decimal prices, integer cents and tax"],
  ["layouts", "Reusable layouts", "Design tokens, responsive dashboards, CRUD resources, filters, actions and sortable boards"],
  ["psychoscript", "Trust boundary", "Worker isolation, host capabilities and execution limits"],
  ["controls", "Layout, controls and events", "Native control bindings, events and layout rules"],
  ["records", "Records, planning and charts", "Table, board, chart and planning data"],
  ["panels", "Native panels", "Desktop file and dialog controls"],
  ["http", "HTTP data producer", "External feeds and snapshot producers"],
  ["browse", "Browse records", "Record browsing example"]
]

// Keep level-four subsections with their parents. A new level-two heading
// ends the previous topic even when it has no level-three children yet.
function bodies(markdown) {
  const parts=markdown.split(/^#{2,3} (.+)$/m)
  const result=new Map()
  for(let i=1;i<parts.length;i+=2) {
    const heading=parts[i].trim()
    if(result.has(heading)) throw Error(`Duplicate guide heading: ${heading}`)
    result.set(heading,parts[i+1].trim())
  }
  return result
}

function constructor(key) {
  if(containers.includes(key)) return `ui.${key}(...children) or ui.${key}(childrenArray)`
  const argument=key==="page" ? "" : constructorArgument(key)
  return `ui.${key}(${argument})`
}

function reference({key,section,schema,behavior,signature=constructor(key)},methods) {
  const api=methods.map(name=>{
    const info=modifierHelp(key,name)
    if(!info) throw Error(`Missing modifier help: ${key}.${name}`)
    const [argument,description]=info
    return {name,signature:`.${name}(${argument})`,description}
  })
  return {signature,section,schema,behavior,modifiers:api}
}

export function helperCards(){
  return Object.entries(helpers).map(([key,[args,behavior,expression,state={}]])=>{
    const section="JavaScript helpers"
    const signature=`ui.${key}(${args})`
    const schema=`Arguments: ${args}`
    const program=`export default function ${key[0].toUpperCase()+key.slice(1)}Example({ui, state, literal}) {\n  return ${expression}\n}`
    return {key,fields:Object.keys(state),source:pageSource(program,state),
      ...reference({key,section,schema,behavior,signature},helperModifiers[key])}
  })
}

export function buildGuide(read) {
  const skill=read(".agents/skills/adria/SKILL.md")
  const manual=bodies(read("APPLICATIONS.md"))
  const recipes=bodies(read("scripts/recipes.md"))
  const gallery=JSON.parse(read("examples/gallery-sources.json"))
  const cards={}
  const groups=new Map()
  for(const entry of entries) {
    const {key,section}=entry
    if(!gallery[key]?.source || cards[key]) throw Error(`Missing or duplicate gallery entry: ${key}`)
    const {source,fields}=gallery[key]
    const api=reference(entry,modifiers[key])
    if(containers.includes(key)) api.schema+=". JavaScript skips null and false children before checking child counts."
    cards[key]={source:pageSource(source,entry.state),fields,...api}
    if(!groups.has(section)) groups.set(section,[])
    groups.get(section).push(cards[key].signature)
  }
  if(components.some(key=>!cards[key]) || components.length!==entries.length)
    throw Error("Guide and native component catalogs differ")
  for(const {key,...card} of helperCards()){
    if(cards[key]) throw Error(`Duplicate builder: ${key}`)
    cards[key]=card
    if(!groups.has(card.section)) groups.set(card.section,[])
    groups.get(card.section).push(card.signature)
  }
  for(const key of Object.keys(helperModifiers)) if(!cards[key]) throw Error(`Missing helper: ${key}`)
  const page=reference({key:"page",section:"Page",schema:"No arguments",
    behavior:"Return a page builder with a detail view. Preview and compact views are optional."},pageModifiers)
  const topics={}
  const add=(id,title,summary,body)=>{
    if(!body || topics[id]) throw Error(`Missing or duplicate guide topic: ${id} (${title})`)
    topics[id]={id,title,summary,text:`# ${title}\n\n${body}`}
  }
  const counter=bodies(skill).get("First page").match(/```js\n[\s\S]*?```/)[0]
  add("overview","Adria guide","A first page and the edit workflow",`Save this as counter.js:

${counter}

Preview: adria --page counter.js
Tray panel: adria --tray counter --page counter.js
Try three temporary desktop widgets: adria --overlay-showcase (add --glass for translucent panels).
For a translucent MCP overlay, pass glass:true to show_overlay. Desktop blur requires macOS.
Pass preview:true for a draggable canvas preview. Click to fill the usable display and press Escape to restore the cards.
Local writable MCP, on desktop overlay requests: show_overlay({name:"count",id:"counter",anchor:"top-left",x:80,y:120}). Temporary interactions only. Use list_overlays({}) and close_overlay({name:"count"}).
Persist: adria --init-workspace Team counter.js
Open: adria --workspace Team

With MCP: get_canvas → validate_app → create_app or update_app → render_app.
Preview temporary bindings with render_app({id,state}) or screenshot_app({id,state,light:true,scrollY:600}).
Find examples with get_patterns and suggest_components. Review edits with
preview_changes. Inspect createdTables for column types and reader app IDs.
Use inspect_component, test_workflow, audit_app and measure_app
for offline checks. Audit at 390×844 and 1280×900. Test the changed workflow
and a previously working path. Workflow steps can check detail JSON with
expectText, bindings with expectState and SQLite row counts with expectCounts.
Repair confirmed regressions and repeat the checks.
See skill for arguments.
For connected apps, see integrations for offline query fixtures. Check populated
and empty states, simulate actions and inspect narrow and wide layouts.
Supply the current workspace revision on every write. Read guide skill for the full workflow.

adria guide list            Browse topics
adria guide components      List component signatures
adria guide ui.button       Inspect a builder and its modifiers
adria guide traps           Diagnose a rejected edit
Append --json for structured output. MCP accepts the same IDs via get_guide({topic}).`)
  add("skill","Adria authoring skill","Inspect, validate, save and verify workspace edits",skill)
  topics.skill.text=skill
  add("components","Component signatures","Builders grouped by purpose; inspect one with ui.NAME",
    `Use adria guide ui.NAME or describe_component({name:"NAME"}) for modifiers and an example.\n\n${page.signature}\n\n`+
    [...groups].map(([section,items])=>`## ${section}\n${items.join("\n")}`).join("\n\n"))
  add("ui.page","Page builder","Canvas metadata, density and page views",
    [page.signature,page.behavior,...page.modifiers.map(m=>`${m.signature}  ${m.description}`)].join("\n"))
  Object.assign(topics["ui.page"],page,{fields:[],source:`export default function PageExample({ui}) {
  return ui.page().title("Home").detail(ui.text("Hello"))
}`})
  cards.page=topics["ui.page"]
  for(const [id,title,summary] of sections) {
    const body=id==="pages" ? recipes.get(title) : manual.get(title)
    add(id,title,summary,body)
  }
  add("traps","Common mistakes","Symptoms and fixes for rejected code, stale state and missing data",
    bodies(skill).get("Common mistakes"))
  const index=Object.values(topics).map(({id,title,summary})=>({id,title,summary}))
  // Older clients use the human-readable titles in topics.
  return {guide:{skill,topics:index.map(x=>x.title),index},topics,components:cards}
}
