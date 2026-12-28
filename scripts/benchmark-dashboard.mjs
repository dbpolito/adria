import {readFile,writeFile,readdir} from "node:fs/promises"
import {basename,join,resolve} from "node:path"
import {pathToFileURL} from "node:url"

// Read reports only. Never include raw prompts, error text, tool inputs or source.
export function summarize(report,run,rates={}){
  const {model,name,turns=[],trace=[]}=report
  const steps=turns.length?turns:[report]
  const checks=steps.flatMap(step=>Object.entries(step.checks??{}))
  const layouts=steps.flatMap(step=>Object.values(step.layouts??{}))
  const peak=key=>Math.max(0,...layouts.map(l=>l[key]??0))||null
  const count=key=>layouts.length?layouts.reduce((n,l)=>n+(l[key]?.length??0),0):null
  const sum=key=>steps.every(s=>Number.isFinite(s.usage?.[key]))?
    steps.reduce((n,s)=>n+s.usage[key],0):null
  const rate=Object.hasOwn(rates,model)?rates[model]:null
  const cost=rate && Object.keys(rate).length && Object.keys(rate).every(k=>
    /^(inputTokens|outputTokens|cachedReadTokens|cachedWriteTokens)$/.test(k) &&
    Number.isFinite(rate[k]) && rate[k]>=0 && sum(k)!==null)?
    Object.entries(rate).reduce((n,[k,v])=>n+v*sum(k),0)/1e6:null
  const score=items=>items.length?`${items.filter(([,ok])=>ok===true).length}/${items.length}`:"—"
  return {run,name,model,harness:report.harness??"unknown",started:report.started??null,
    result:report.passed?"Pass":"Fail",checks:score(checks),
    preservation:score(checks.filter(([k])=>/^(records|draft|migrations|unrelated|linked|preserved)$/.test(k))),
    safeguards:score(checks.filter(([k])=>/^(prompt|blocked|rollback)$/.test(k))),
    seconds:report.seconds,calls:report.calls,failures:report.failures,
    discovery:trace.filter(t=>/get_guide|describe_|get_example|search_components|get_patterns|suggest_components/.test(t)).length,
    output:sum("outputTokens"),cost,views:layouts.length,warnings:count("warnings"),labels:count("accessibility"),
    nodes:peak("detailNodes"),bytes:peak("widgetBytes"),mount:peak("mountMicros")}
}

function Benchmarks({ui,state}){
  const rows=REPORT_ROWS
  const group=[
    ["result","checks","preservation","safeguards"],
    ["seconds","calls","failures","discovery"],
    ["views","warnings","labels","nodes"],
    ["bytes","mount","output","cost"]
  ][state.view]
  return ui.page().title("Benchmarks").wide(true).detail(ui.container(
    ui.statGrid([["Cases",rows.length],["Passed",rows.filter(r=>r.result==="Pass").length],
      ["Tool failures",rows.reduce((n,r)=>n+r.failures,0)],["Views",rows.reduce((n,r)=>n+r.views,0)]]),
    ui.segmented("view").options(["Checks","Agent","Layout","Cost"]).onChange(()=>{state.sort=0;state.page=0}),
    ui.dataGrid(rows,["run","name","harness","model",...group],{search:"term",sort:"sort",page:"page",limit:8}),
    ui.text(["Checks passed / attempted. Missing checks are unscored.",
      "Elapsed seconds include verification. Discovery counts guide and reference lookups.",
      "Warnings and missing labels across all views. Nodes show peak tree size.",
      "Peak snapshot bytes and mount microseconds. Output tokens and estimated USD where available."][state.view]).color("muted")
  ))
}

export function dashboard(rows){
  if(!rows.length || rows.length>100) throw Error("Select 1–100 reports")
  const data=rows.map(row=>({...row,cost:row.cost==null?"—":row.cost.toFixed(4)}))
  return "export default "+Benchmarks.toString().replace("REPORT_ROWS",()=>JSON.stringify(data))+
    '\nexport const defaults = {"view":0,"term":"","sort":0,"page":0}\n'
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const rates=JSON.parse(process.env.ADRIA_BENCH_RATES??"{}")
  const rows=[]
  for(const dir of process.argv.slice(2)){
    for(const file of (await readdir(dir)).sort().filter(f=>f.endsWith(".report.json"))){
      rows.push(summarize(JSON.parse(await readFile(join(dir,file),"utf8")),basename(resolve(dir)),rates))
    }
  }
  const source=dashboard(rows)
  if(process.env.ADRIA_DASHBOARD) await writeFile(process.env.ADRIA_DASHBOARD,source,{flag:"wx"})
  console.log(JSON.stringify(rows,null,2))
}
