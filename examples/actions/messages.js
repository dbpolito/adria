if(!state.draft.trim()) throw Error("Write a message first")
const messages=[...state.messages,["You",state.draft.slice(0,150)]].slice(-12)
return batch(update({state:{messages,count:messages.length,draft:""}}),
 replace("thread",{key:"thread",...repeat(messages,([label,message])=>({callout:literal(message),tone:"neutral",label,color:label==="You"?"rose":"blue"}))}))
