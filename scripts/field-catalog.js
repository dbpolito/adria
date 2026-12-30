// Browser-safe subset of the catalog, also consumed by the editor.
export const range = {
  min:{argument:'value',default:0},
  max:{argument:'value',default:100},
  step:{argument:'amount',default:1}
}

const release='Run on release, after the slider updates its binding.'
const change='Run after the binding changes.'
const field=(behavior,value,properties=[],example={},onChange=change)=>({
  argument:'field',binding:'integer',behavior,value,properties,example,
  events:onChange?{onChange:{description:onChange,arguments:[],reactive:true}}:{}
})
const label={label:'Send updates'}
const bounds=Object.keys(range)
export const integerControls={
  slider:field('Drag to change the value. `onChange` fires on release.',65,bounds,{color:'accent',step:range.step.default},release),
  stepper:field('Adjust by `step` within `min` and `max`.',4,[...bounds,'label']),
  pagination:field('Step through numeric pages. Supply the page bounds and use the value in other views.',2,bounds,{},null),
  rating:field('Choose one to five stars.',4),
  calendar:field('Select a day of the month. `year` (1900–2400) and `month` (1–12) fix the calendar.',14,
    ['year','month','disabledDates','sundayFirst'],{year:2026,month:12}),
  checkbox:field('Click the square or its label to toggle an independent setting between 0 and 1.',1,['label'],label),
  switch:field('Flip a binary setting between 0 and 1.',1,['label'],label),
  toggle:field('Press the labeled control to toggle 0 or 1.',1,['label','variant'],label)
}
