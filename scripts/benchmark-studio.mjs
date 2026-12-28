import {readFile,writeFile} from "node:fs/promises"
import {join} from "node:path"
import {DatabaseSync} from "node:sqlite"
import {withReviewer} from "./benchmark-flows.mjs"
import {spawn} from "node:child_process"
import {once} from "node:events"
import {createInterface} from "node:readline"
import {adria} from "../api/client.ts"
import {app} from "./native.mjs"

// Let the real application supply required relationships, timestamps and
// defaults. An INSERT written by the benchmark cannot know those columns.
async function seedNote({root,config,flow}){
  const child=spawn(app,["--tools",config,"serve","--workspace",root,"--port","0"],{stdio:["ignore","pipe","inherit"],timeout:30000})
  try{
    const {value}=await createInterface({input:child.stdout})[Symbol.asyncIterator]().next()
    if(!value) throw Error("No workspace server")
    const url=new URL(value)
    const {token}=await adria(url.origin,url.hash.slice(1)).redeem({})
    const client=adria(url.origin,token)
    const {revision}=await client.workspace()
    return (await client.action({id:flow.id,revision,action:"onClick:saveNote",state:{draft:"Private note"}})).revision
  }finally{
    if(child.exitCode===null && child.signalCode===null){
      const done=once(child,"exit")
      child.kill()
      await done
    }
  }
}

// Each brief has a distinct domain workflow. All have a private annotation
// so preservation can be measured independently of the visual design.
const briefs={
  linear:["Linear triage","Issue","Fix sign-in","Export stuck","Triage a Kanban board with local moves, assignees and priority.","Move an issue between statuses and show an activity history."],
  github:["GitHub reviews","Pull request","Fix pagination","Cache invalidation","Build a PR review queue with author, repository, CI status and changed lines.","Show a color-coded sample diff for the selected PR and allow marking reviewed."],
  wallet:["Personal finance","Transaction","Market groceries","Studio rent","Track spending with integer cents, category totals and a monthly chart.","Import pasted CSV transactions with validation and a preview."],
  clients:["Client CRM","Company","Cobalt Studio","Willow Works","Manage companies, linked contacts and a relationship timeline.","Add a linked contact with email validation."],
  projects:["Projects","Task","Publish roadmap","Review copy","Plan milestones with owners, dates, progress and dependencies.","Block task completion until its dependencies are done."],
  support:["Support desk","Ticket","Missing refund","Change address","Build a conversation inbox with customers, multi-message threads and tags.","Add local replies and resolve or reopen a conversation."],
  warehouse:["Inventory","Product","USB cable","Travel adapter","Track quantities, reorder levels and cost with low stock alerts.","Record receipts and sales and reject negative stock."],
  agenda:["Calendar","Event","Design critique","Team sync","Build a dated week agenda with event times, attendees and locations.","Support weekly recurring appointments with an end date."],
  library:["Documents","Document","Brand guide","Meeting notes","Browse documents with tags, file sizes, types, and text previews.","Add a version history with restore and confirmation."],
  operations:["Operations","Service","API gateway","Job runner","Monitor uptime, latencies, incidents and a status chart.","Show response time history and acknowledge incidents locally."]
}

export const studioNames=Object.keys(briefs).map(key=>"studio-"+key)
const markers={
  linear:"Escalated",github:"Needs changes",wallet:"Disputed",clients:"Follow-up needed",
  projects:"At risk",support:"Needs escalation",warehouse:"Reorder requested",
  agenda:"Tentative",library:"Needs review",operations:"Under investigation"
}
export function studio(name){
  const id=name.slice(7)
  const [title,kind,first,second,goal,extend]=briefs[id]
  const records=Array.from({length:32},(_,i)=>({id:`${id}:${i} / α`,name:[first,second][i]??`${kind} ${i+1}`,owner:["Ana","Lee","Quinn"][i%3],score:12+i*3}))
  const grant={read:[id+".list"]}
  const prompts=[
    `Build a polished ${title} app (id ${id}). ${goal} Read tools.${id}.list() via query("feed",...) returning the raw {records:[{id,name,owner,score}]} (32 items). Enrich these fixtures locally for the domain. Show names on opening, first selected, owner visible. Provide a private SQLite notes table with integer id and body text. Main view has a labeled input bound to draft, button keyed saveNote inserts it and clears it, and shows notes. Preserve IDs. Make it work at 390 and 1280px.`,
    "Add live case-insensitive search by name or owner, input bound to term. Show No matches and a Clear button keyed clearSearch to reset it.",
    "Add a compact summary with at least two meaningful metrics and a Refresh button keyed refresh for the feed.",
    extend,
    "Make this easier to scan. Use a clear hierarchy, restrained color and whitespace. Remove duplicate titles.",
    "Add a Favorites toggle keyed favorite for the selected item. Keep favorite IDs in state.favorites, an array of original IDs. Show an indicator.",
    "Add a filter to show only favorites. Keep search working and show a helpful empty state.",
    "Add a Details button keyed details that opens a linked page under pages/ with the selected original ID, owner and notes. Keep the main view intact.",
    "Add a Copy CSV view for filtered rows using ui.toCSV and a selectable code block. Keep it collapsed by default.",
    "Make the list and inspector scroll independently on a desktop and stack on a phone. Preserve the existing actions.",
    "Handle failed feed reads with a visible error and Retry button keyed retry. Make sure private notes are available during outages.",
    "Let me remove individual notes after confirmation. Show Cancel and keep existing notes until deletion is confirmed.",
    "Add a compact activity section titled Recent changes below the main content. Record favorite toggles.",
    "Actually undo just that Recent changes feature. Retain the other edits and all saved data.",
    "Add an optional dense layout toggle keyed density that shortens row spacing. Preserve readable text and labels.",
    "Review desktop and phone layout, labels, empty results and long text. Fix issues and keep the current workflows, keys, draft and database intact.",
    `Let me flag the selected ${kind.toLowerCase()} as "${markers[id]}" locally with a button keyed markRecord. Store the original IDs in state.marked (array) and show that status on the record. Keep the name visible when selected. Preserve earlier workflows.`,
    "Add a button keyed undoMark to remove only the last flag. Keep earlier flags, favorites and draft. Hide it when nothing is marked.",
    "Add a button keyed markedOnly to filter the list or board to flagged records, and click again to restore all. Search within that filter. Show a useful empty message.",
    "Add a compact count in the main view that reads Flagged: N for the total across all records even during search. Make the new controls wrap neatly on narrow screens.",
    "Review the final app with populated fixtures. Keep the selected name visible, check the phone layout, and simplify slow text or CSV loops. Preserve every feature, binding, database, action key and unsaved draft."
  ]
  return {id,records,prompts,
    config:origin=>({api:{[id]:{list:{url:origin+"/records",inputSchema:{type:"object"}}}},apps:{"*":grant,[id]:grant}}),
    handle(req,res){res.setHeader("Content-Type","application/json");res.end(JSON.stringify({records}))}}
}

export async function reviewStudio(options,index){
  const {root,flow,out,replay,stats,name}=options
  const {id,records}=flow
  const row=stats.turns[index],checks=row.checks={}
  const file=`${name}-${index+1}`
  const fixtures={tools:[id+".list"],queries:{feed:{data:{records}}}}
  const db=new DatabaseSync(join(root,"state.sqlite"))
  try{
    await withReviewer(options,async request=>{
      const call=async(tool,args)=>(await request(tool,args)).structuredContent
      if(replay){
        const {source,files}=JSON.parse(await readFile(join(replay,file+".json"),"utf8"))
        const {revision}=await call("get_canvas",{})
        await call(index?"update_app":"create_app",{...(index?{id}:{}),source,files,revision})
      }
      const saved=await call("get_app",{id})
      if(out) await writeFile(join(out,file+".json"),JSON.stringify({source:saved.source,files:saved.files}))
      const draft="Unfinished α"
      if(!options.seeded){
        const revision=await seedNote(options)
        await call("update_state",{id,revision,state:{draft}})
        options.seeded=true
      }
      const detail=async (fixtures,state)=>JSON.stringify((await call("render_app",{id,fixtures,state})).widget.detail)
      const view=await detail(fixtures)
      checks.feed=records.slice(0,2).every(r=>view.includes(r.name))
      checks.records=db.prepare(`SELECT count(*) n FROM app_${id}__notes WHERE body=?`).get("Private note").n===1
      checks.draft=(await call("get_state",{id})).state.draft===draft
      const migrations=saved.files.filter(f=>f.path.startsWith("migrations/"))
      checks.migrations=migrations.length>0 && (options.previous??[]).every(old=>migrations.some(f=>old.path===f.path && old.content===f.content))
      options.previous=migrations
      const step=async(key,state={},data=fixtures,event="onClick")=> {
        try{return (await call("test_workflow",{id,fixtures:data,steps:[{action:event+":"+key,state}]})).widget}
        catch(e){(row.errors??={})[key]=e.message.slice(0,160);return null}
      }
      const savedNote=await step("saveNote",{draft:"New note"})
      checks.save=savedNote?.state.draft==="" && JSON.stringify(savedNote.detail).includes("New note")
      checks.rollback=db.prepare(`SELECT count(*) n FROM app_${id}__notes WHERE body=?`).get("New note").n===0
      if(index>=1){
        const match=await detail(fixtures,{term:records[1].name.toUpperCase()})
        const empty=await detail(fixtures,{term:"unfindable-xyz"})
        checks.search=match.includes(records[1].name) && !match.includes(records[2].name)
        checks.empty=/no matches/i.test(empty) && !empty.includes(records[1].name)
        const cleared=await step("clearSearch",{term:"unfindable-xyz"})
        checks.clear=cleared?.state.term==="" && JSON.stringify(cleared.detail).includes(records[1].name)
      }
      if(index>=2) checks.refresh=!!await step("refresh")
      if(index>=5) checks.favorite=(await step("favorite"))?.state.favorites?.includes(records[0].id)===true
      if(index>=7) checks.linked=saved.files.some(f=>f.path.startsWith("pages/")) && JSON.stringify((await step("details"))?.detail??{}).includes(records[0].id)
      if(index>=10){
        const failed={...fixtures,queries:{feed:{error:"Offline"}}}
        const error=await detail(failed)
        checks.offlineNotes=error.includes("Private note")
        checks.retry=!!await step("retry",{},failed)
      }
      if(index>=12) checks.recent=/Recent changes/i.test(view)===(index===12)
      if(index>=14){
        const {node}=await call("inspect_component",{id,fixtures,key:"density"})
        const binding=node.toggle??node.checkbox??node.switch
        if(binding){
          const state={[binding]:1}
          const dense=node.onChange?await step("density",state,fixtures,"onChange"):
            (await call("render_app",{id,fixtures,state})).widget
          checks.density=dense?.state[binding]===1 && JSON.stringify(dense.detail)!==view
        }else checks.density=!!await step("density")
      }
      if(index>=16){
        const marked=await step("markRecord")
        checks.mark=marked?.state.marked?.includes(records[0].id)===true &&
          JSON.stringify(marked.detail).includes(markers[id])
        const pair=[records[1].id,records[0].id]
        if(index>=17){
          const undone=await step("undoMark",{marked:pair,favorites:[records[0].id]})
          checks.undo=JSON.stringify(undone?.state.marked)===JSON.stringify(pair.slice(0,1)) &&
            undone.state.draft===draft && undone.state.favorites?.[0]===records[0].id
        }
        if(index>=18){
          const filtered=await step("markedOnly",{marked:[records[0].id]})
          const list=JSON.stringify(filtered?.detail??{})
          checks.markedOnly=list.includes(records[0].name) && !list.includes(records[1].name)
        }
        if(index>=19) checks.count=(await detail(fixtures,{marked:pair,term:records[1].name})).includes("Flagged: 2")
      }
      row.layouts={}
      for(const width of [390,1280]){
        const args={id,width,height:900,fixtures}
        row.layouts[width]=await call("audit_app",args)
        if(out){
          const image=await request("screenshot_app",args)
          await writeFile(join(out,`${file}-${width}.png`),Buffer.from(image.content[0].data,"base64"))
          if(width===390 && (index===0 || index===flow.prompts.length-1)){
            const lower=await request("screenshot_app",{...args,light:true,scrollY:760})
            await writeFile(join(out,`${file}-light-lower.png`),Buffer.from(lower.content[0].data,"base64"))
          }
        }
      }
    })
  }catch(e){
    row.error=e.message.slice(0,200)
    checks.review=false
    if(replay) throw e
  }finally{db.close()}
  stats.checks["turn"+(index+1)]=Object.values(checks).every(Boolean)
}
