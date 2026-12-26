import test from "node:test"
import assert from "node:assert/strict"
import {execFileSync} from "node:child_process"
import {mkdtemp,writeFile,rm} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {fileURLToPath} from "node:url"
import {run} from "./native.mjs"

// Run with node --test scripts/fluent-generation.test.mjs.
const tasks = [
  // Edit a profile name in a vertical form. Enter and Save both update the heading.
  {
    name:"profile",
    state:{name:"",saved:"Guest"},
    fluent:`export default function Profile({ui,state}) {
  function save() { state.saved = state.name }
  return ui.column(
    ui.text(state.saved).size("title").color("muted"),
    ui.input("name").hint("Name").onSubmit(save),
    ui.button("Save").color("accent").onClick(save).key("save")
  ).gap(12)
}`,
    steps:[
      [d=>d.column[1].onSubmit,{name:"Ada"},{saved:"Ada"},d=>d.column[0].text,"Ada"],
      [d=>d.column[2].onClick,{name:"Lin"},{saved:"Lin"},d=>d.column[0].text,"Lin"]
    ]
  },
  // Put a ticket quantity between two inline controls. Keep at least one ticket.
  {
    name:"tickets",
    state:{qty:1},
    fluent:`export default function Tickets({ui,state}) {
  return ui.row(
    ui.button("Less").onClick(()=>{ if(state.qty>1) state.qty-- }).key("less"),
    ui.text(state.qty).size("title"),
    ui.button("More").color("accent").onClick(()=>state.qty++).key("more")
  )
}`,
    steps:[2,0,0].map((index,i)=>[d=>d.row[index].onClick,{}, {qty:i===0?2:1},d=>d.row[1].text,i===0?"2":"1"])
  },
  // Map delivery slots to rows. Each Choose button updates the current slot above the list.
  {
    name:"delivery",
    state:{slot:"Choose delivery"},
    fluent:`export default function Delivery({ui,state}) {
  return ui.column(
    ui.text(state.slot).size("title"),
    ...["Morning","Evening"].map(label=>ui.row(
      ui.text(label),
      ui.button("Choose").onClick(()=>state.slot=label).key(label)
    ))
  ).gap(12)
}`,
    steps:["Evening","Morning"].map((slot,i)=>[d=>d.column[2-i].row[1].onClick,{}, {slot},d=>d.column[0].text,slot])
  },
  // Confirm cancellation inline. Replace the cancel button with a prompt and action row, then allow backing out.
  {
    name:"booking",
    state:{confirm:false,cancelled:false},
    fluent:`export default function Booking({ui,state}) {
  return state.confirm ? ui.column(
    ui.text("Cancel booking?").color("muted"),
    ui.row(
      ui.button("Back").onClick(()=>state.confirm=false),
      ui.button("Confirm").onClick(()=>state.cancelled=true).key("confirm")
    ),
    ui.text(state.cancelled?"Cancelled":"Reserved")
  ).gap(12) : ui.button("Cancel booking").onClick(()=>state.confirm=true)
}`,
    steps:[
      [d=>d.onClick,{}, {confirm:true},d=>d.column[0].text,"Cancel booking?"],
      [d=>d.column[1].row[0].onClick,{}, {confirm:false},d=>d.button,"Cancel booking"],
      [d=>d.onClick,{}, {confirm:true},d=>d.column[0].text,"Cancel booking?"],
      [d=>d.column[1].row[1].onClick,{}, {cancelled:true},d=>d.column[2].text,"Cancelled"]
    ]
  }
]

async function exercise(dir,{name,fluent,state,steps}) {
  const file=join(dir,name+".js")
  await writeFile(file,fluent)
  await writeFile(join(dir,name+".state.json"),JSON.stringify(state))
  const {widgets:[page]} = JSON.parse(execFileSync("./adria",["--compile-page",file],{
    cwd:fileURLToPath(new URL("..",import.meta.url)),encoding:"utf8",stdio:"pipe",timeout:10000
  }))
  const {id} = page
  assert.deepEqual(page.state,state)
  for (const [handler,input,expected,read,value] of steps) {
    Object.assign(page.state,input)
    const action = handler(page.detail).script
    const {patches} = JSON.parse(await run({id,action,widgets:[page]}))
    assert.equal(patches.length,1)
    const [{update,...patch}] = patches
    assert.equal(update,id)
    Object.assign(page.state,patch.state)
    // A no-op (Less at the minimum) can omit unchanged detail.
    if (patch.detail !== undefined) page.detail = patch.detail
    for (const [key,result] of Object.entries(expected)) assert.equal(page.state[key],result,action)
    assert.equal(read(page.detail),value,action)
  }
}

for (const task of tasks) test(task.name,async t=>{
  const dir = await mkdtemp(join(tmpdir(),"adria-generation-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await exercise(dir,task)
})

for (const expression of [
  'ui.text("Guest",{size:"title"})',
  'ui.button("Save",{onClick:()=>{}})',
  'ui.column([ui.text("Guest")],{gap:12})',
  '({text:"Guest"})',
  'ui.column([{text:"Guest"}])',
  'ui.page().detail({text:"Guest"})',
  'ui.page().preview({text:"Guest"}).detail(ui.text("OK"))',
  'ui.dialog(ui.text("Confirm")).primary({button:"OK",onClick:{toast:"Saved"}})',
  'ui.page({title:"Profile",detail:ui.text("Guest")})'
]) test(`worker rejects legacy props: ${expression}`,async()=>{
  const id = "legacy"
  const program = `export default function Legacy({ui}) { return ${expression} }`
  await assert.rejects(run({id,action:"mount",widgets:[{id,program,state:{}}]}))
})
