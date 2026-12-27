// The host validates each structured operation and supplies physical table names.
let cursor=0
const tables=new Map()
const reads=new Map()
function request(op) {
  const write=["insert","update","delete"].includes(op.op)
  const key=JSON.stringify(op)
  if(write) reads.clear()
  else if(reads.has(key)) return reads.get(key)
  const answer=context.answers[cursor++]
  if(!answer) throw {request:op}
  if(key!==JSON.stringify(answer.query)) throw Error("Database requests changed during render")
  if(!write) reads.set(key,answer.value)
  return answer.value
}

function migrate(up,filename,fresh) {
  const steps=[]
  up({
    schema:{create(name,build) {
      if(tables.has(name)) throw Error(filename+": table already exists: "+name)
      const columns={}
      function add(field,type) {
        if(Object.hasOwn(columns,field)) throw Error("Duplicate column "+field)
        const column=columns[field]={type}
        return {
          unique(){column.unique=true;return this},
          default(value){column.default=value;return this},
          references(table){column.references=table;return this}
        }
      }
      let bound=false
      build({
        id:()=>add("id","integer"),
        string:key=>add(key,"string"),
        integer:key=>add(key,"integer"),
        foreignId:key=>add(key,"integer"),
        bind:()=>bound=true
      })
      if(!Object.hasOwn(columns,"id")) throw Error("Table needs an id: "+name)
      tables.set(name,{columns,bound})
      if(context.answers) steps.push({op:"create",name,columns,bound})
      else if(state[name]==null) {
        fresh.add(name)
        state[name]=[]
      }
    }},
    db:{table(name) {
      if(!tables.has(name)) throw Error("Unknown table "+name)
      return {insert(values) {
        const rows=Array.isArray(values)?values:[values]
        if(rows.length>100) throw Error("At most 100 records per insert")
        if(context.answers) steps.push({op:"insert",name,rows})
        else if(fresh.has(name)) {
          const {columns}=tables.get(name)
          for(const fields of rows) localQuery({op:"insert",name,where:{},fields},columns)
        }
      }}
    }}
  })
  if(context.answers) request({op:"migrate",filename,steps})
}

const db={
  table(name) {
    if(!tables.has(name)) throw Error("Unknown table "+name)
    const {columns,bound}=tables.get(name)
    const check=key=>{
      if(!Object.hasOwn(columns,key)) throw Error("Unknown column "+key)
      return key
    }
    function query(where={},order="",desc=false,limit=100,offset=0,search=null) {
      function run(op,fields={},column=order) {
        if(["insert","update","delete"].includes(op) && event==="mount") throw Error("Write records in an event handler")
        if((op==="update"||op==="delete") && !Object.keys(where).length) throw Error("Missing where clause")
        for(const key of Object.keys(fields)) check(key)
        const statement={op,name,where,order:column,desc,limit,offset,fields,search}
        return context.answers&&!bound?request(statement):localQuery(statement,columns)
      }
      return {
        where(key,value){return query({...where,[check(key)]:value},order,desc,limit,offset,search)},
        search(keys,text){return query(where,order,desc,limit,offset,{keys:keys.map(check),text})},
        orderBy(key,direction="asc"){
          if(!["asc","desc"].includes(direction)) throw Error("Use asc or desc")
          return query(where,check(key),direction==="desc",limit,offset,search)
        },
        limit(n){if(!Number.isInteger(n)||n<1||n>100) throw Error("Limit must be 1–100");return query(where,order,desc,n,offset,search)},
        offset(n){if(!Number.isSafeInteger(n)||n<0) throw Error("Invalid offset");return query(where,order,desc,limit,n,search)},
        get:()=>run("get"),
        find(id){return this.where("id",id).limit(1).get()[0]},
        count:()=>run("count"),
        sum(key){if(columns[check(key)].type!=="integer") throw Error("Expected an integer column");return run("sum",{},key)},
        insert:fields=>run("insert",fields),
        update:fields=>run("update",fields),
        delete:()=>run("delete")
      }
    }
    return query()
  }
}

// Native workspaces restore definitions from SQLite without executing old
// callbacks. Portable previews rebuild the schema around their in-memory rows.
if(context.files?.length) {
  const files=new Map(context.files)
  const done=new Set()
  if(context.answers) {
    const catalog=request({op:"catalog"})
    for(const row of catalog.runs) done.add(row.filename)
    for(const {name,definition,bound} of catalog.tables) {
      const columns=JSON.parse(definition)
      tables.set(name,{columns,bound})
    }
  }
  const fresh=new Set()
  const names=[...files.keys()].filter(k=>k.startsWith("migrations/")).map(k=>k.slice(11)+".js")
  for(const filename of names.sort()) {
    if(done.has(filename)) continue
    const stem=filename.slice(0,-3)
    migrate(files.get("migrations/"+stem),filename,fresh)
  }
  if(context.answers) for(const [name,table] of tables) {
    if(!table.bound) continue
    const rows=request({op:"bound",name})
    state[name]??=rows
  }
}

// Portable previews and drag-and-drop bindings use the same operations.
function localQuery({op,name,where,order,desc,limit,offset,fields,search},columns) {
  const rows=state[name]
  const matches=rows.filter(row=>Object.keys(where).every(k=>row[k]===where[k]) &&
    (!search || search.keys.some(k=>String(row[k]).toLowerCase().includes(search.text.toLowerCase()))))
  if(op==="count") return matches.length
  if(op==="sum") return matches.reduce((total,row)=>total+row[order],0)
  if(op==="get") {
    if(order) matches.sort((a,b)=>(desc?-1:1)*(a[order]<b[order]?-1:a[order]>b[order]?1:0))
    return matches.slice(offset,offset+limit)
  }
  if(op==="delete") {
    for(const [other,s] of tables) for(const [key,col] of Object.entries(s.columns))
      if(col.references===name && state[other]?.some(row=>matches.some(r=>r.id===row[key]))) throw Error("Record in use")
    state[name]=rows.filter(row=>!matches.includes(row))
    return
  }
  const insert=op==="insert"
  if(!insert && Object.hasOwn(fields,"id")) throw Error("Cannot update id")
  const next=insert?[...rows,{...fields}]:rows.map(r=>matches.includes(r)?{...r,...fields}:r)
  if(insert && columns.id.type==="integer") next[rows.length].id??=rows.reduce((n,r)=>Math.max(n,r.id),0)+1
  for(const [key,col] of Object.entries(columns)) {
    const seen=new Set()
    for(const row of next) {
      if(!Object.hasOwn(row,key)) row[key]=col.default
      const value=row[key]
      if(col.type==="integer"?!Number.isSafeInteger(value):typeof value!=="string") throw Error("Invalid "+key)
      if((key==="id"||col.unique)&&seen.has(value)) throw Error("Duplicate "+key)
      seen.add(value)
      if(col.references && !state[col.references].some(r=>r.id===value)) throw Error("Unknown "+col.references)
    }
  }
  state[name]=next
}
