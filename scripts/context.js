const {widgets,id,event,answers,fixtures} = JSON.parse(inputJSON)
const widget = key => widgets.find(w => w.id === key)
const {state,initialState} = widget(id)
const update = (fields, target=id) => ({update:target, ...fields})
const batch = (...patches) => ({patches})
function notificationText(message,body) {
  if(typeof message!=="string" || (body!==undefined && typeof body!=="string"))
    throw Error("Use notify(message) or notify(title, body)")
  return body===undefined?message:message+": "+body
}
const replace = (key,node,target=id) => update({replace:{key,node}},target)
const literal = value => String(value).replaceAll("{","｛").replaceAll("}","｝")
const repeat = (rows, render) => rows.length ? {column:rows.map(render)} : {callout:"No records",tone:"neutral",align:"center",color:"muted"}
