const amounts=state.columns.map(stage=>state.deals.reduce((sum,d)=>sum+(d.column===stage.id?d.amount:0),0))
const won=state.deals.filter(d=>d.column==="Won").length
const revenue="$"+amounts[2].toString().replace(/\B(?=(\d{3})+(?!\d))/g,",")
return batch(update({state:{revenue,won}}),
  replace("summary",{key:"summary",callout:won+" won · "+revenue+" closed.",color:"mint"}),
  update({state:{revenue,won,amounts}},"revenue"),
  replace("deals",{key:"deals",bars:amounts,color:"mint"},"revenue"))
