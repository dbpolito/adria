import assert from 'node:assert/strict'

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
  }
]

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
    for(const event of ['mount',action]){
      if(event===action) Object.assign(widget.state,edit)
      const {patches}=JSON.parse(await run({id,action:event,widgets:[widget]}))
      assert.equal(patches.length,1)
      const {update,state,detail}=patches[0]
      assert.equal(update,id)
      assert.deepEqual(state,event==='mount'?{}:delta)
      Object.assign(widget.state,state)
      checkScene({...widget,detail},scenario,event===action)
    }
  }
}
