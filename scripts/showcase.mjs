import {writeFile} from "node:fs/promises"
import {run} from "./native.mjs"

// The same functions run inside PsychoScript at build time and after each action.
function Customers({ui,state,data,literal,share}) {
  const rows = data.accounts
  const total = rows.reduce((sum,row)=>sum+row[2],0)
  const active = rows.filter(r=>r[3]==="Active").length
  const add = () => {
    const name = state.name.trim()
    if(!name || rows.some(r=>r[0]===name)) throw Error("Enter a unique company name")
    rows.push([name,"You",state.value*100,"Trial"])
    state.name = ""
    state.query = ""
    state.count = rows.length
    state.page = 0
    share("analytics",{state:{customers:rows.length}})
  }
  return ui.dashboard([
    ui.kpi(String(rows.length),{label:"Companies",pad:0}),
    ui.kpi("$"+total.toString().replace(/\B(?=(\d{3})+(?!\d))/g,","),{label:"Pipeline value",pad:0}),
    ui.kpi(String(active),{label:"Active accounts",pad:0})
  ],ui.divider(true),ui.resourceList([
    ui.search("query",{hint:"Search…"}),
    ui.link("Revenue report",{bind:"analytics",align:"center",color:"muted"}),
    ui.dialog([ui.input("name",{label:"Company",hint:"Company name"}),
      ui.stepper("value",{label:"Value in $100 units",max:100,reactive:false}),
      ui.button("Add company",{key:"add",onClick:add,required:["name"],color:"accent"})],
      {label:"+   Company",color:"accent",height:200})
  ],ui.table([["Company","Owner","Value","Stage"],...rows.map(r=>r.map(literal))],{
    key:"accounts",options:["text","text","usd","status"],filter:"query",sort:"sort",
    selection:"selected",page:"page",bind:"record",limit:6,color:"accent",
    expanded:rows.map(r=>literal(r[0])+"   /   Account lead: "+literal(r[1])+"   /   "+r[3])
  })))
}

function Analytics({ui,state,data}) {
  const series = data.periods[state.period]
  const last = series[0][series[0].length-1]
  const previous = series[1][series[1].length-1]
  return ui.column([
    ui.row([ui.segmented("period",{options:["3 mo","6 mo","1 yr"],color:"accent"}),
      ui.link("View companies",{bind:"customers",align:"end",color:"muted"})]),
    ui.dashboard([
      ui.kpi("$"+last+"k",{label:"Revenue",pad:0}),
      ui.kpi("+"+Math.round(100*(last/previous-1))+"%",{label:"Growth",color:"mint",pad:0}),
      ui.kpi("{customers}",{label:"Companies",pad:0})
    ],ui.panel([ui.chart(series,{type:"multiLine",bind:"sample",options:["Current · $k","Previous · $k"],height:180})],{label:"Revenue by period"}),
    ui.row([ui.section([ui.bars(data.channels[state.period],{color:"accent",height:104}),ui.caption("Direct   /   Referral   /   Search   /   Partners",{color:"muted"})],{label:"Acquisition"}),
    ui.section([ui.keyValue([["Subscription","68%"],["Services","24%"],["Other","8%"]])],{label:"Revenue mix"})]))
  ],{gap:22})
}

function Projects({ui,state,data,literal}) {
  const done = state.lanes.split(",").filter(x=>x==="2").length
  const add = () => {
    if(!state.task.trim()) throw Error("Enter a task")
    if(data.tasks.length>=12) throw Error("Board limit reached")
    data.tasks.push(state.task.trim())
    state.lanes += ",0"
    state.task = ""
    state.count = data.tasks.length
  }
  return ui.column([
    ui.row([ui.input("task",{hint:"New task…",key:"entry",onSubmit:add}),
      ui.button("+   Add task",{onClick:add,key:"create",color:"accent",required:["task"]}),
      ui.link("Settings",{bind:"settings",color:"muted",align:"end"})]),
    ui.divider(true),
    ui.kanban("lanes",{bind:"order",columns:3,hint:"Backlog|In progress|Completed",options:data.tasks.map(literal),
      key:"board",onChange:()=>{state.finished=done}}),
    ui.progress(String(Math.round(done*100/data.tasks.length)),{color:"mint"}),
    ui.caption(done+" of "+data.tasks.length+" tasks complete",{color:"muted"})
  ],{gap:16})
}

function Settings({ui,state}) {
  const save = () => { state.saved=1 }
  return ui.workspace("tab",{
    General:ui.settings([
      ["Workspace",ui.input("name",{label:"Display name"}),ui.input("owner",{label:"Contact email"})],
      ["Preferences",ui.segmented("week",{label:"First day of the week",options:["Monday","Sunday"],color:"accent"}),
        ui.switch("compact",{label:"Use a compact activity summary",color:"accent"}),
        state.compact ? ui.caption("3 updates today",{color:"muted"}) : ui.feed([["09:12","Board revised"],["10:28","Review added"],["11:16","Report published"]])]
    ]),
    Notifications:ui.settings([["In-app notifications",
      ui.switch("reviews",{label:"Review requests",color:"accent"}),
      ui.switch("mentions",{label:"Direct mentions",color:"accent"}),
      ui.caption("These preferences are local to this example.",{color:"muted"})]]),
    Profile:ui.column([ui.heading("Profile"),ui.keyValue([["Name","{name}"],["Email","{owner}"]]),
      ui.button("Confirm profile",{key:"confirm",onClick:save,color:"accent"}),
      ui.status("Profile confirmed",{show:"saved",color:"mint"})])
  })
}

const widgets = []
function page(id,title,fn,state,data,label,value,caption,color) {
  const position = [[-210,-132,.5],[210,-132,.5],[-210,132,.5],[210,132,.5]][widgets.length]
  widgets.push({id,title,position,wide:true,color,state,data,program:"export default "+fn.toString(),
    preview:{flex:[{text:label,variant:"caption",color:"muted"},{text:value,variant:"metric"},{text:caption,variant:"caption",color}]}})
}
page("customers","Customers",Customers,{query:"",sort:0,page:0,selected:"",record:0,name:"",value:12,count:8},
  {accounts:[["Arbor Studio","Maya Chen",18400,"Active"],["Northwind","Eli Park",9600,"Trial"],
    ["Forma","Rae Ellis",22000,"Active"],["Parallel","Maya Chen",6700,"Pending"],
    ["Daylight","Eli Park",14200,"Active"],["Bureau","Rae Ellis",8500,"Active"],
    ["Sora","Maya Chen",6300,"Trial"],["Octave","Eli Park",12100,"Pending"]]},
  "Relationships","{count} companies","Accounts and opportunities","mint")
page("analytics","Revenue overview",Analytics,{period:0,sample:11,customers:8},
  {periods:[[[12,16,15,22,24,29,26,32,37,36,41,48],[9,12,13,14,20,19,22,23,27,26,33,39]],
    [[20,31,28,48,59,52,66,79,82,78,89,94],[18,23,28,32,43,48,55,59,62,69,70,77]],
    [[28,42,51,64,76,93,119,108,136,162,175,198],[19,31,35,46,65,80,87,97,110,106,128,141]]],
    channels:[[56,39,21,18],[44,31,35,12],[68,44,37,29]]},
  "Revenue overview","{pick:period,$48k,$94k,$198k}","{customers} companies","lilac")
page("projects","Product roadmap",Projects,{task:"",lanes:"0,0,1,1,2,2",order:"",count:6,finished:2},
  {tasks:["Keyboard navigation","Usage reports","Import contacts","Project templates","Account roles","Billing history"]},
  "Product roadmap","{count} tasks","{finished} completed","blue")
page("settings","Settings",Settings,{tab:0,name:"Meridian",owner:"team@example.org",week:0,compact:1,reviews:1,mentions:0,saved:0},{},
  "Settings","{name}","Workspace preferences","amber")
for(const w of widgets) {
  const {patches} = JSON.parse(await run({id:w.id,action:"mount",widgets}))
  w.detail = patches[0].detail
}
await writeFile(new URL("../examples/showcase.json",import.meta.url),JSON.stringify({title:"Meridian",widgets},null,1)+"\n")
