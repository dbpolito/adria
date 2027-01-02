// Build-time only. Ship the schemas, skill and reference material in the
// executable so a client never needs checkout access or a JavaScript runtime.
import {globSync} from "node:fs"
import {buildGuide} from "./guide.mjs"

const string={type:"string"}, object={type:"object"}
const id={...string,description:"App or widget ID from get_canvas"}
const revision={type:"integer",description:"Current workspace revision returned by get_canvas. Reread on conflict."}
const source={...string,description:"Full index.js, including imports and optional export const defaults"}
const files={type:"array",items:{type:"object",required:["path"],additionalProperties:false,
  oneOf:[{required:["content"]},{required:["fromApp"]}],
  properties:{path:{...string,description:"pages/Name.js or a new migrations/TIMESTAMP_name.js"},content:string,
    fromApp:{...string,description:"Copy this linked page from another app ID instead of supplying content. The copy is independent."}}}}
const position={type:"array",items:{type:"number"},minItems:3,maxItems:3,description:"[x,y,depth] in canvas coordinates, depth 0–1"}
const dimensions={type:"array",items:{type:"number"},description:"[width,height] in 180–900 by 100–700, or [] for automatic"}
const layout={position,dimensions,wide:{type:"boolean"}}
const tools=[]
function tool(name,description,properties={},required=[],write=false,destructive=false){
  if(write){properties={revision,...properties};required=["revision",...required]}
  const schema={type:"object",properties,required,additionalProperties:false}
  tools.push({name,description,schema:JSON.stringify(schema),fields:Object.keys(properties),required,write,destructive})
}
tool("get_canvas","Read workspace title, revision and all app/widget IDs and layout without live state.")
tool("update_canvas","Rename the canvas, group or arrange widgets in one validated change.",{title:string,widgets:{type:"array",items:{
  type:"object",additionalProperties:false,properties:{id,...layout,group:{type:"string",description:"Same group name links widgets for dragging. Empty string detaches. Maximum 48 UTF-8 bytes."}},required:["id"]}}},[],true)
tool("get_app","Read a widget's source files and defaults. Live state is separate.",{id},["id"])
tool("create_app","Create and mount a JavaScript app. ID is the lowercased exported function name.",{source,files,...layout},["source"],true)
tool("update_app","Replace index.js and/or upsert linked files together. Existing defaults and compatible live state are preserved.",{id,source,files},["id"],true)
tool("edit_file","Replace one unique literal occurrence in index.js or a linked page.",{id,path:string,old:string,replacement:string},["id","path","old","replacement"],true)
tool("duplicate_app","Copy a page with its migrations and defaults under a fresh ID. No live rows or drafts are copied.",{id,name:string},["id","name"],true)
tool("delete_app","Remove a widget and its live UI state. Source directory and database tables remain reserved. Requires confirm=true.",{id,confirm:{type:"boolean",const:true}},["id","confirm"],true,true)
tool("add_widget","Add a declarative widget with id, title, position, preview and detail. For JavaScript use create_app.",{widget:object},["widget"],true)
tool("update_widget","Patch a declarative widget's title, color, preview, compact, detail or layout. Use update_canvas for app layout.",{id,patch:object},["id","patch"],true)
tool("get_state","Read an app's live UI bindings, which can contain private drafts.",{id},["id"])
tool("update_state","Patch live UI bindings and validate the resulting widget.",{id,state:object},["id","state"],true)
tool("database_schema","Read the app's SQLite table definitions and applied migration filenames.",{id},["id"])
const fixtures={type:"object",additionalProperties:false,required:["queries"],
  description:'Offline query results after transformation, e.g. {"tools":["support.list"],"queries":{"tickets":{"data":[{"id":"T1"}]}}}. Supply only synthetic data. Tool names satisfy presence checks; calls and loaders never run.',
  properties:{tools:{type:"array",items:string},queries:{type:"object",additionalProperties:{type:"object",properties:{data:{},error:string},additionalProperties:false}}}}
tool("validate_app","Test a proposed create or update in memory. Omit id for a new page. Returns the rendered widget without saving.",{id,source,files,fixtures})
tool("render_app","Mount a saved app and inspect its component tree and state. Supply temporary state bindings without saving. External queries are deferred. Use fixtures for populated, empty or failed reads.",{id,fixtures,state:object},["id"])
const panel={...string,description:"Session-local panel name, 1–40 letters, digits, _ or -."}
const inset={type:"integer",minimum:0,maximum:16384,description:"Inward offset in logical points from the anchored edge. Defaults to 12. Omit for center."}
tool("show_overlay","Show a temporary interactive panel on the MCP host desktop. Only when requested. Supply exactly one of saved id, inline Kit content or standalone page source. Reusing a name replaces that panel. No workspace saves or external tools.",{
  name:panel,id,content:{...object,description:'One declarative Kit node, e.g. {"text":"Ready"}'},source:{...string,description:"Self-contained default page function with optional JSON defaults. No imports."},
  state:object,anchor:{enum:["top-left","top-right","bottom-left","bottom-right","center"],default:"top-right"},x:inset,y:inset,
  width:{type:"integer",minimum:280,maximum:1600,default:420},height:{type:"integer",minimum:140,maximum:1200,default:320},
  seconds:{type:"integer",minimum:1,maximum:3600,default:300},light:{type:"boolean"},
  glass:{type:"boolean",default:false,description:"Translucent backing with native desktop blur on macOS. Transparency depends on the compositor."},
  preview:{type:"boolean",default:false,description:"Start with a draggable canvas preview. Click to fill the usable display and hide sibling panels. Escape restores the cards."}
},["name"])
tool("list_overlays","List floating desktop panels owned by this MCP session.")
tool("close_overlay","Dismiss this session's named panel. Safe to repeat.",{name:panel},["name"])
const viewport={width:{type:"integer",minimum:360,maximum:1600},height:{type:"integer",minimum:360,maximum:1200}}
const workflowStep={type:"object",additionalProperties:false,required:["action"],properties:{
  action:string,state:object,expectText:string,expectState:object,
  expectCounts:{type:"object",maxProperties:16,additionalProperties:{type:"integer",minimum:0}}
}}
tool("test_workflow","Simulate 1–16 script actions with temporary state and SQLite changes. Each state patch renders before checking the action. Check resulting detail JSON with expectText, individual binding values with expectState and app table row counts with expectCounts. Same action syntax as simulate_action. Returns the final widget. No saves, external tools or confirmed writes.",{id,fixtures,steps:{type:"array",minItems:1,maxItems:16,items:workflowStep}},["id","steps"])
tool("audit_app","Mount offline, check layout, input labels and repeated headings, measure detail tree and snapshot, and report declared interactions. Use test_workflow to exercise them.",{id,fixtures,...viewport},["id"])
tool("measure_app","Measure one offline mount in microseconds, serialized widget bytes, detail nodes and depth. Includes worker startup.",{id,fixtures},["id"])
tool("inspect_component","Inspect a rendered detail node by its exact key, including bindings and callbacks. Omit key to inspect the root.",{id,key:string,fixtures},["id"])
tool("preview_changes","Validate an app edit offline and preview source, linked files, migrations and layout without saving. createdTables lists new columns, binding and read permissions by app ID.",{id,source,files,fixtures,...layout},["id"])
tool("suggest_components","Match a short intent such as invoice, search or dashboard against component names, signatures and descriptions.",{query:string},["query"])
tool("get_patterns","List application patterns or return the runnable example with linked pages and migrations for one pattern.",{name:string})
tool("simulate_action","Run a script callback from render_app with optional temporary bindings. Append :index to onCardClick, :column:row to onItemClick, :from:to to onColumnMove or :source:from:target:to to onMove or onCardMove (zero-based indices). No saves, external tools or confirmed writes.",{id,action:string,state:object,fixtures},["id","action"])
tool("get_errors","Mount each saved page in isolation and report current render errors without external tools.",{id})
tool("inspect_layout","Check repeated headings and estimate wrapping and width constraints for a saved page. Review warnings and optional cosmetic padding hints against a screenshot.",{id,...viewport,fixtures},["id"])
tool("screenshot_app","Render a saved app as a PNG with external tools disabled. Optional temporary state, light theme and vertical page offset in points. May include private bindings.",{id,...viewport,fixtures,state:object,light:{type:"boolean"},scrollY:{type:"integer",minimum:0,maximum:1000000}},["id"])
tool("screenshot_canvas","Render the workspace as a PNG with external tools disabled. May include private bindings.",viewport)
tool("list_connections","List configured connection names, status and effective tool grants for an app; omit id for a new app.",{id})
tool("describe_tool","Discover the schema of one granted tool, e.g. linear.list_issues. Contacts its server without calling the tool.",{id,path:string},["path"])
tool("get_guide","Omit topic for the authoring skill and topic index. Use a topic ID (database, integrations, traps), list, or ui.NAME for a builder reference.",{topic:string})
tool("search_components","Find components and helpers by name. If no name matches, search behavior descriptions, e.g. money or retry. Omit query to list all.",{query:string})
tool("describe_component","Get a builder signature, supported modifiers, behavior, schema, working JavaScript and bindings.",{name:string},["name"])
tool("list_examples","List bundled JavaScript apps.")
tool("get_example","Read a complete example including linked files and migrations.",{name:string},["name"])

export function authorData(root,read){
  const examples={}
  for(const file of globSync("examples/*.js",{cwd:root}).map(p=>p.replaceAll("\\","/")).sort()){
    const name=file.slice(9,-3)
    if(["showcase","report"].includes(name)) continue
    const source=read(file)
    const linked=[...source.matchAll(/^import \w+ from "\.\/(pages\/\w+\.js)"/gm)]
      .map(([,path])=>({path,content:read("examples/"+path)}))
    for(const path of globSync(`examples/${name}/migrations/*.js`,{cwd:root}).sort())
      linked.push({path:"migrations/"+path.split(/[\\/]/).pop(),content:read(path)})
    examples[name]={source,files:linked}
  }
  const data={tools,...buildGuide(read),examples}
  return Object.entries(data).map(([key,value])=>
    `\npub fn author_${key}() -> str { ${JSON.stringify(JSON.stringify(value)).replaceAll("$",()=>"$$")} }\n`).join("")
}
