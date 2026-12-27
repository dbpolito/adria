const items=state.cells.split("|")
const costs=[0,3,6].map(i=>Number(items[i+1])*Number(items[i+2]))
if(!costs.every(x=>Number.isSafeInteger(x)&&x>=0))return replace("result",{key:"result",callout:"Use nonnegative whole dollar costs.",tone:"error"})
const total="$"+costs.reduce((a,b)=>a+b,0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,",")
return batch(update({state:{total,costs}}),replace("result",{key:"result",column:[
 {kpi:total,label:"Projected cost",color:"amber"},{bars:costs,color:"amber"},
 repeat(costs,(cost,j)=>({text:literal(items[j*3])+"     $"+cost}))]}))
