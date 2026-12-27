const point=j=>[50+34*Math.cos(j*2*Math.PI/state.arms),50+44*Math.sin(j*2*Math.PI/state.arms)]
const canvas=Array.from({length:state.arms},(_,j)=>({line:[...point(j),...point(j+state.seed)],color:["mint","blue","rose","lilac"][j%4]}))
return replace("art",{key:"art",canvas})
