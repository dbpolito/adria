let {month,year,day}=state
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
)
