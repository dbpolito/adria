const {widgets,id,event} = JSON.parse(inputJSON)
const widget = key => widgets.find(w => w.id === key)
const {state,data} = widget(id)
const update = (fields, target=id) => ({update:target, ...fields})
const batch = (...patches) => ({patches})
const replace = (key,node,target=id) => update({replace:{key,node}},target)
const literal = value => String(value).replaceAll("{","｛").replaceAll("}","｝")
const repeat = (rows, render) => rows.length ? {column:rows.map(render)} : {empty:"No records"}
