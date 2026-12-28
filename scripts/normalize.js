const {id,widgets,action,loaderNotice}=JSON.parse(inputJSON)
const value=JSON.parse(outputJSON)
if(!value || typeof value!=="object") throw Error("Expected an update")
const patches=Array.isArray(value.patches)?value.patches:[value]
if(!patches.length || patches.length>12) throw Error("Expected 1–12 updates")
if(action==="mount" && widgets.find(w=>w.id===id)?.program?.trim().startsWith("export default function")
  && (patches.length!==1 || patches[0]?.update!==id || !patches[0]?.detail))
  throw Error("Mount must render only the current page. Use share inside an event handler.")
const output=[]
for(const patch of patches) {
  const w=widgets.find(w=>w.id===patch?.update)
  if(!w || Object.keys(patch).some(k=>!["update","state","preview","detail","compact","replace","title","color","wide","position","dimensions"].includes(k)))
    throw Error("Scripts can only update existing widgets")
  const {replace,...op}=patch
  if(!output.length && w.id===id && (w.program||"").trim().startsWith("export default function")) {
    if(op.color===(w.color??"lilac")) delete op.color
    if(op.wide===(w.wide??false)) delete op.wide
    for(const key of ["detail","compact","preview","title","color","wide"])
      if(JSON.stringify(op[key])===JSON.stringify(w[key])) delete op[key]
    if(op.state) op.state=Object.fromEntries(Object.entries(op.state).filter(([key,val])=>JSON.stringify(w.state?.[key])!==JSON.stringify(val)))
  }
  const roots=["compact","preview","detail"]
  for(const name of roots) if(name in op) w[name]=op[name]
  if(replace) {
    const {key,node}=replace
    if(!key || node?.key!==key) throw Error("Replacement must keep the component key")
    let hits=0
    const visit=(parent,name,root)=>{
      const n=parent[name]
      if(!n || typeof n!=="object") return
      if(n.key===key) {
        parent[name]=node
        op[root]=w[root]
        hits++
        return
      }
      for(const children of Object.values(n)) {
        if(Array.isArray(children)) children.forEach((_,i)=>visit(children,i,root))
      }
    }
    for(const root of roots) visit(w,root,root)
    if(hits!==1) throw Error("Component key must match exactly once")
  }
  output.push(JSON.parse(JSON.stringify(op)))
}
if(action==="mount" && value.notification!==undefined) throw Error("Use notify inside an action")
const notification=value.notification??loaderNotice
if(notification!==undefined){
  if(typeof notification!=="string" || !notification.trim() ||
     notification.length>180 || /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(notification))
    throw Error("Use a single-line notification of 1–180 characters inside an action")
}
return JSON.stringify({patches:output,notification,cardDialog:value.cardDialog})
