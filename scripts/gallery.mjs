import {writeFile} from "node:fs/promises"

const text = text => ({text})
const caption = text => ({text,size:"small",color:"muted"})
const column = (...column) => ({column})
const row = (...row) => ({row})
const card = (label,...card) => ({card,label})
const action = (button,script,color="mint") => ({button,onClick:{script},color})
const nav = (bind,pages) => ({sidebar:Object.values(pages),options:Object.keys(pages),bind,color:"blue"})
const pos = [[-340,-145,.5],[0,-165,.8],[340,-145,.5],[-340,130,.4],[0,155,.65],[340,130,.5]]
const apps = []
function app(id,title,color,state,preview,detail,extra={}) {
  apps.push({id,title,color,position:pos[apps.length],state,preview,detail,...extra})
}

app("pipeline","Sales pipeline","mint",{
  columns:["Qualified","Negotiating","Won"].map(name=>({id:name,name})),
  deals:[["Atlas",8400,"Qualified"],["Glow",2800,"Qualified"],["Oak",4200,"Negotiating"],["Nova",1100,"Negotiating"],["Iris",3200,"Won"]]
    .map(([name,amount,column])=>({id:name,name,amount,column,description:"$"+amount.toLocaleString("en-US")})),
  view:0,revenue:"$3,200",won:1},
  column(caption("CLOSED REVENUE"),{size:"display",text:"{revenue}",color:"mint"},{status:"{won} won · 5 opportunities",color:"mint"}),
  column(
    {kanban:"deals",bind:"columns"},
    caption("Drag deals between stages. Publish to update both dashboards."),
    row(action("Publish forecast","publish"),{link:"View revenue",bind:"revenue",color:"blue"}),
    {key:"summary",callout:"Current forecast: $3,200 closed.",color:"mint"}
  ),{
    program:`const amounts=state.columns.map(stage=>state.deals.reduce((sum,d)=>sum+(d.column===stage.id?d.amount:0),0))
const won=state.deals.filter(d=>d.column==="Won").length
const revenue="$"+amounts[2].toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,",")
return batch(update({state:{revenue,won}}),
  replace("summary",{key:"summary",callout:won+" won · "+revenue+" closed.",color:"mint"}),
  update({state:{revenue,won,amounts}},"revenue"),
  replace("deals",{key:"deals",bars:amounts,color:"mint"},"revenue"))`
  })

const series = [[22,39,44,35,54,65,61,80],[12,25,20,40,30,49,42,55]]
const plot = (kind,samples,options=[]) => ({[kind]:samples,bind:"sample",...(options.length?{options}:{})})
const paired = (label,a,label2,b) => ({grid:[card(label,a),card(label2,b)],columns:2})
app("revenue","Revenue lab","blue",{revenue:"$3,200",won:1,tab:0,sample:1,amounts:[11200,5300,3200]},
  column({status:"Revenue lab",color:"blue"},{multiLine:series}),
  nav("tab",{
    Forecast:column(row({kpi:"{revenue}",label:"Closed",color:"mint"},{kpi:"{won} / 5",label:"Won"}),
      {key:"deals",bars:[11200,5300,3200],color:"mint"},caption("Qualified    /    Negotiating    /    Won"),{link:"Open pipeline",bind:"pipeline",color:"mint"}),
    Trends:column(plot("multiLine",series,["New","Returning"]),plot("stackedBars",series,["New","Returning"]),caption("Drag across either chart to inspect the same period.")),
    Markets:paired("OHLC",plot("candlestick",[[35,50,30,45],[45,53,32,38],[38,60,33,55],[55,76,42,70],[70,79,50,56]]),"Net change",plot("waterfall",[[35,0],[0,12],[30,0],[0,6],[8,0]])),
    Segments:column(paired("Reach",{bubble:[[10,12,5],[20,56,23],[38,22,32],[57,42,29],[72,64,18],[90,35,14]]},"Scores",{radar:[[80,55,90,75,45],[50,78,40,50,90]]}),
      paired("Regions",{treemap:[[44,22],[24,40],[18,8],[14,22]]},"Conversion",{funnel:[[100,0],[83,0],[65,0],[29,0],[11,0]]})),
    Distribution:paired("Scatter",{scatter:[[12,22],[20,40],[24,31],[28,50],[33,45],[35,56],[42,63],[68,66]]},"Dependencies",{network:[[10,55,1,2],[40,85,2,3],[42,20,3,4],[80,75,4,1],[100,35,0,3]]})
  }))

app("studio","Component studio","lilac",{page:0,split:41,tags:"0,2",role:"",members:"1",tone:"blue",q:"",choice:0,priority:"0,1,2,3",date:"2026-12-25",time:"13:30",asset:"",note:"",code:"return update({state:{tone:'mint'}})",sort:0,selected:"",shown:"0,1,2",widths:"120,100,80",record:0,owner1:"Ivy",owner2:"Sam",owner3:"Ana",query:""},
  column({size:"title",text:"Component studio"},{swatch:"{tone}",pad:10},caption("Layout   /   Forms   /   Overlays")),
  nav("page",{
    Layout:column({split:[card("Inspector",text("Drag the divider to resize the preview.")),card("Preview",{swatch:"{tone}"},{delta:"+18% this week"})],bind:"split",height:155,breakpoint:420},
      {colorPicker:"tone",label:"Accent"},{tooltip:"The divider stacks the panels in narrow windows.",label:"Responsive behavior",color:"blue"}),
    Fields:column(row({combo:"role",hint:"Search roles",label:"Role",options:["Designer","Engineer","Manager"]},{multiSelect:"tags",label:"Access",options:["Reports","Billing","Settings"]}),
      {transfer:"members",label:"Team",options:["Ivy","Ana","Sam","Jo"],color:"mint"}),
    Schedule:column(row({datePicker:"date",label:"Date"},{timePicker:"time",label:"Time"}),{callout:"{date}  ·  {time}"},
      row({dateRange:"range",label:"Choose date range"},{monthPicker:"month",label:"Choose month"},{map:"location",label:"Apple Maps"}),
      {reorder:"priority",label:"Run of show",options:["Introductions","Review","Planning","Next steps"]}),
    Overlays:column({row:[
      {dialog:[{multiSelect:"tags",options:["Reports","Billing","Settings"]}],label:"Permissions",title:"Team permissions",height:160,actionsAlign:"split",secondary:"Close",primary:{button:"Done",onClick:{toast:"Permissions updated locally."}}},
      {drawer:[{colorPicker:"tone",label:"Accent"},{swatch:"{tone}"},{transfer:"members",options:["Ivy","Ana","Sam","Jo"]}],label:"Preferences"},
      {popover:[{button:"Open inbox",onClick:{open:"messages"}},{button:"Open pipeline",onClick:{open:"pipeline"}}],label:"Navigate"}]},
      {popover:[{command:"q",hint:"Filter sections",options:["Layout","Fields","Schedule","Overlays"],bind:"page"}],label:"Find section",height:320},
      {hoverCard:[caption("The preview uses the current accent."),{swatch:"{tone}"}],label:"Preview theme",color:"lilac"}),
    Records:column(row({input:"query",hint:"Filter projects…"},
      {popover:[{multiSelect:"shown",options:["Project","Owner","Status"]}],label:"Columns"}),
      {table:[["Project","Owner","Status"],["Atlas","{owner1}","Active"],["Luna","{owner2}","Pending"],["Nimbus","{owner3}","Review"]],
        editable:true,selection:"selected",widths:"widths",visible:"shown",bind:"record",filter:"query",sort:"sort",
        expanded:["Atlas · Design system","Luna · Mobile app","Nimbus · Client dashboard"],color:"mint"},
      caption("Select a row to expand it. Edit owners inline or drag header dividers to resize columns."),
      {text:"Selected records: {selected}"}),
    Documents:column({textarea:"note",label:"Edit notes"},{richText:"summary",label:"Edit formatted summary"},{codeEditor:"code",label:"Edit code as text"},
      caption("Choose local files to preview. Only names you accept are shared with the canvas."),
      {grid:["image","gallery","compare","audio","video","pdf","attachment"].map(kind=>({[kind]:"asset",label:kind})),columns:3}),
    Patterns:column({sidebar:[
      {appShell:[{card:[{size:"title",text:"Inbox"},{size:"small",text:"Sample activity"}],color:"blue"},
        {sticky:[{size:"title",text:"Recent updates"},{feed:Array.from({length:10},(_,i)=>[`${9+i}:00`,["Review started","Comment added","Build finished"][i%3]])}],height:154}]},
      column({row:[
        {iconButton:"bell.fill",color:"amber",onClick:{toast:"New review request."}},
        {button:"Toggle loading",onClick:{toggle:"loading"}},
        {button:"Send",loading:"loading",onClick:{toast:"Local preview sent."}}]},
        {spinner:"Fetching sample data…",show:"loading",color:"mint"},
        {callout:"Example of an inline error.",tone:"error",show:"loading",equals:0})
    ],options:["Shell","Feedback"],bind:"pattern",color:"mint"})
  }))
Object.assign(apps.at(-1).state,{range:"",month:"",location:"37.7749,-122.4194",summary:"**Review** the proposed timeline.",pattern:0,loading:0})

app("budget","Budget sheet","amber",{cells:"Design|12|95|Engineering|28|120|Research|8|80",total:"$5,140",timeline:0,phase:0},
  column(caption("PROJECT BUDGET"),{size:"display",text:"{total}",color:"amber"},{sparkline:[4,5,3,8,10,9,14],color:"amber"}),
  column({sheet:"cells",limit:3,options:["Discipline","Hours","Rate ($)"]},
    action("Recalculate","calculate","amber"),
    {key:"result",column:[{kpi:"{total}",label:"Projected cost",color:"amber"},{bars:[1140,3360,640],color:"amber"}]},
    {accordion:[{gantt:[[0,4],[2,9],[5,11]],options:["Design","Engineering","Research"],bind:"phase"}],bind:"timeline",label:"Delivery timeline"}
  ),{
    program:`const items=state.cells.split("|")
const costs=[0,3,6].map(i=>Number(items[i+1])*Number(items[i+2]))
if(!costs.every(x=>Number.isSafeInteger(x)&&x>=0))return replace("result",{key:"result",callout:"Use nonnegative whole dollar costs.",tone:"error"})
const total="$"+costs.reduce((a,b)=>a+b,0).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,",")
return batch(update({state:{total,costs}}),replace("result",{key:"result",column:[
 {kpi:total,label:"Projected cost",color:"amber"},{bars:costs,color:"amber"},
 repeat(costs,(cost,j)=>({text:literal(items[j*3])+"     $"+cost}))]}))`})

app("messages","Team thread","rose",{draft:"",count:2,messages:[["Ana","Can we ship the new report?"],["Ivy","Checking the forecast."]]},
  column({size:"small",text:"TEAM THREAD",color:"rose"},{size:"title",text:"{count} messages"},{text:"Release review"}),
  column({key:"thread",column:[{callout:"Can we ship the new report?",tone:"neutral",label:"Ana"},{callout:"Checking the forecast.",tone:"neutral",label:"Ivy",color:"blue"}]},
    {input:"draft",hint:"Write a message…",onSubmit:{script:"post"}}, {...action("Post locally","post","rose"),required:["draft"]},
    caption("Local thread. No messages leave this canvas.")),
  {program:`if(!state.draft.trim()) throw Error("Write a message first")
const messages=[...state.messages,["You",state.draft.slice(0,150)]].slice(-12)
return batch(update({state:{messages,count:messages.length,draft:""}}),
 replace("thread",{key:"thread",...repeat(messages,([label,message])=>({callout:literal(message),tone:"neutral",label,color:label==="You"?"rose":"blue"}))}))`})

app("custom","Custom components","blue",{seed:5,arms:7,mode:0,drawing:"",points:"12,40,42,20,65,75,88,50",node:1,offset:"0",inspect:0,source:"pipeline",expr:"widget(state.source).state",out:""},
  column({size:"title",text:"PsychoScript"},{size:"small",text:"Drop source: {source}",color:"blue"},{sparkline:[2,8,1,6,3,7,2]}),
  {tabs:[column({key:"art",canvas:[{circle:[50,50,38],color:"blue"}]},
    {stepper:"arms",min:3,max:20,label:"Vertices"},{stepper:"seed",min:1,max:15,label:"Stride"},
    action("Draw component","draw","blue"),caption("A confined program returns a new native canvas using the two controls.")),
    column({drawing:"drawing",height:300,color:"mint"},{button:"Clear sketch",size:"small",onClick:[{clear:"drawing"},{notify:"Sketch cleared"}]}),
    column({workflow:"points",bind:"node",options:["Intake","Review","Test","Release"],height:300,color:"blue"},
      caption("Select a step and drag on the canvas to move it."),{contextMenu:[{button:"Reset",onClick:[{set:"points",to:""},{notify:"Layout reset"}]}],label:"Layout options   ⋯"}),
    column(caption("Scroll to inspect the event log."),{virtualList:Array.from({length:250},(_,i)=>`Event ${i+1}   ·   ${["Document loaded","Rendered","Updated"][i%3]}`),page:"offset",limit:9}),
    column(caption("Drop another widget on this one to change the source. Current source: {source}"),{console:"expr",bind:"out"},{jsonViewer:"state",bind:"inspect"})
  ],options:["PsychoScript","Sketch","Workflow","Event log","Console"],bind:"mode",color:"blue"},
  {drop:"source",program:`const point=j=>[50+34*Math.cos(j*2*Math.PI/state.arms),50+44*Math.sin(j*2*Math.PI/state.arms)]
const canvas=Array.from({length:state.arms},(_,j)=>({line:[...point(j),...point(j+state.seed)],color:["mint","blue","rose","lilac"][j%4]}))
return replace("art",{key:"art",canvas})`})

await writeFile(new URL("../examples/apps.json",import.meta.url),JSON.stringify({title:"Application studio",widgets:apps},null,1)+"\n")

const planner = {
  id:"calendar",title:"Team calendar",position:[0,-135,0.55],wide:true,color:"mint",
  state:{day:25,month:12,year:"2026",time:"14:00",title:"",count:1,
  events:[{day:25,month:12,year:"2026",time:"09:30",title:"Design review"}]},
  preview:column({size:"title",text:"{year} / {month} / {day}"},{status:"{count} events",color:"mint"}),
  detail:column(
    row({...action("←  Previous","prev"),size:"small"},{size:"title",text:"{year} / {month}",align:"center"},{...action("Next  →","next"),size:"small"}),
    row(column({key:"month",calendar:"day",month:12,year:2026,color:"mint",onChange:{script:"list"}}),column({size:"title",text:"Day {day}"},
      {key:"events",column:[row(text("09:30 · Design review"),{...action("Remove","remove:0","rose"),confirm:"Remove this local event?",size:"small"})],show:"day",equals:25},
      {input:"title",hint:"Event title"},{timePicker:"time",label:"Start time"},{...action("Add event","add"),required:["title"]})),
    caption("Select a day to see its events. Events are local to this workspace.")
  ),
  program:`let {month,year,day}=state
if (event==="prev"||event==="next") {
 month += event==="prev" ? -1 : 1
 if(month===0){month=12;year=String(Number(year)-1)}
 if(month===13){month=1;year=String(Number(year)+1)}
 day=1
}
const same = item => item.month===month && item.year===year && item.day===day
if(event==="add"){
 if(!state.title.trim())throw Error("Enter a title")
 if(state.events.length>=60)throw Error("Schedule full")
 state.events.push({month,year,day,time:state.time,title:state.title.trim().slice(0,100)})
}
if (event.startsWith("remove:")) {
 const ix=Number(event.slice(7))
 if(!state.events[ix] || !same(state.events[ix])) throw Error("Refresh the selected day first")
 state.events.splice(ix,1)
}
const items=state.events.map((item,ix)=>({...item,ix})).filter(same).sort((a,b)=>a.time<b.time?-1:a.time>b.time?1:0)
if(items.length>16)throw Error("Choose another day")
return batch(
 update({state:{day,month,year,count:items.length,title:event==="add"?"":state.title,events:state.events}}),
 replace("month",{key:"month",calendar:"day",year:Number(year),month,color:"mint",onChange:{script:"list"}}),
 replace("events",{key:"events",show:"day",equals:day,...repeat(items,item=>({row:[
   {text:item.time+" · "+literal(item.title)},
   {button:"Remove",confirm:"Remove this local event?",size:"small",color:"rose",onClick:{script:"remove:"+item.ix}}
 ]}))})
)`
}
await writeFile(new URL("../examples/schedule.json",import.meta.url),JSON.stringify({title:"Schedule",widgets:[planner]},null,2)+"\n")
