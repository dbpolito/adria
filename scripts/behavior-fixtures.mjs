import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pageSource} from './page-source.mjs'

// Deliberately independent of the SDK builders: changes to wire keys, callback
// names, sparse patches or record identity should break these expectations.
const button=(button,key,extra={})=>({button,key,...extra,onClick:{script:`onClick:${key}`}})
const records=[{id:'007/a',name:'Ada',custom:{tier:'gold'}},{id:'007/b',name:'Bo',custom:{tier:'blue'}}]
export const scenarios=[
  {
    id:'counter',initial:{count:0},edit:{},delta:{count:1},action:'onClick:increment',
    program:`export default function Counter({ui,state}){
      return ui.column(ui.text(String(state.count)),
        ui.button("Increment").key("increment").onClick(()=>{state.count++}))
    }`,
    tree:({count})=>({column:[{text:String(count)},button('Increment','increment')]})
  },
  {
    id:'entry',initial:{name:'',saved:''},edit:{name:' Ada '},delta:{saved:'Ada'},action:'onClick:save',
    program:`export default function Entry({ui,state}){
      return ui.column(ui.input("name").label("Name"),
        ui.button("Save").key("save").required(["name"]).confirm("Save entry?")
          .onClick(()=>{state.saved=state.name.trim()}),ui.text(state.saved))
    }`,
    tree:({saved})=>({column:[{input:'name',label:'Name'},
      button('Save','save',{required:['name'],confirm:'Save entry?'}),{text:saved}]})
  },
  {
    id:'directory',initial:{records,row:0,picked:''},edit:{row:2},delta:{picked:'007/b'},action:'onClick:open',
    program:`export default function Directory({ui,state}){
      return ui.column(ui.table([["Name"],...state.records.map(r=>[r.name])]).bind("row"),
        ui.button("Open record").key("open").onClick(()=>{state.picked=state.records[state.row-1].id}),
        ui.text(state.picked))
    }`,
    tree:({picked})=>({column:[{table:[['Name'],['Ada'],['Bo']],bind:'row'},button('Open record','open'),{text:picked}]})
  },
  {
    id:'navigation',initial:{route:'people'},edit:{},delta:{route:'people.person'},action:'onClick:next',
    back:'onClick:prev',
    program:`export default function Navigation({ui}){
      return ui.routes("route",ui.route("people",({go})=>
        ui.button("Open").key("next").onClick(()=>go("person"))).child(
          ui.route("person",({back})=>ui.button("Return").key("prev").onClick(back))))
    }`,
    tree:({route})=>route==='people'?button('Open','next'):button('Return','prev',{trail:['Person']})
  }
]

export const permission={
  id:'permission',initial:{count:0},action:'onClick:send',
  fixtures:{tools:['demo.send'],queries:{}},
  program:`export default function Permission({ui,state,tools}){
    return ui.button("Send").key("send").onClick(()=>{
      state.count++
      return tools.demo.send({})
    })
  }`
}

export const transaction={
  id:'ledger',initial:{count:0},action:'onClick:abort',commit:'onClick:save',
  migration:'2026_12_28_000001_create_entries',
  schema:`function CreateEntries({schema}){
    schema.create("entries",t=>{t.id();t.string("name")})
  }`,
  program:`export default function Ledger({ui,state,db}){
    const entries=db.table("entries")
    function save(){
      entries.insert({name:"Ada"})
      state.count=entries.count()
    }
    return ui.column(ui.text(String(entries.count())),
      ui.button("Abort").key("abort").onClick(()=>{
        save()
        if(state.count===1) throw Error("Ledger rejected")
      }),
      ui.button("Save").key("save").onClick(save))
  }`
}

export function checkLedger(widget,count){
  assert.deepEqual(widget.state,{count})
  assert.equal(widget.detail.column[0].text,String(count))
}

export async function writeFixture(dir,{id,program,initial,migration,schema}){
  const path=join(dir,id+'.js')
  if(migration){
    const folder=join(dir,id,'migrations')
    await mkdir(folder,{recursive:true})
    await writeFile(join(folder,migration+'.js'),'export default '+schema)
  }
  await writeFile(path,pageSource(program,initial))
  return path
}

export function fixtureWidget({id,initial,program}){
  return {id,title:id,program,position:[0,0,0.5],preview:{text:id},state:structuredClone(initial),initialState:structuredClone(initial)}
}

export function checkScene(widget,scenario,after){
  const {initial,edit,delta,tree}=scenario
  const state=after?{...initial,...edit,...delta}:initial
  assert.deepEqual(widget.state,state)
  assert.deepEqual(widget.detail,tree(state))
}

export async function checkWorker(run){
  for(const scenario of scenarios){
    const {id,action,edit,delta}=scenario
    const widget=fixtureWidget(scenario)
    for(const event of ['mount',action,scenario.back].filter(Boolean)){
      if(event===action) Object.assign(widget.state,edit)
      const {patches}=JSON.parse(await run({id,action:event,widgets:[widget]}))
      assert.equal(patches.length,1)
      const {update,state,detail}=patches[0]
      assert.equal(update,id)
      assert.deepEqual(state,event==='mount'?{}:event===action?delta:scenario.initial)
      Object.assign(widget.state,state)
      checkScene({...widget,detail},scenario,event===action)
    }
  }
  const {id,action,fixtures}=permission
  await assert.rejects(async()=>run({id,action,fixtures,widgets:[fixtureWidget(permission)]}),/Offline fixtures cannot call tools/)
}
