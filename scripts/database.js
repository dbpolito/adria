// The host validates each structured operation and supplies physical table names.
let cursor=0
const tables=new Map()
const reads=new Map()
const lookups=new Map()
// A connected mount can render twice: first without data, then with a
// selected remote record. Reuse only the final read-only batch by exact
// statement, never by position across those two views. Actions and writes
// retain strict replay ordering.
let tail=context.answers?.length??0
if(event==="mount" && context.tools){
  while(tail && ["get","count","sum"].includes(context.answers[tail-1].query.op)) tail--
}
function request(op) {
  const write=["insert","update","delete","sync","migrate"].includes(op.op)
  const key=JSON.stringify(op)
  if(write) {reads.clear();lookups.clear()}
  else if(reads.has(key)) return reads.get(key)
  if(event==="mount" && context.tools && cursor===tail && cursor<context.answers?.length){
    for(;cursor<context.answers.length;cursor++){
      const cached=context.answers[cursor]
      reads.set(JSON.stringify(cached.query),cached.value)
    }
    if(!write && reads.has(key)) return reads.get(key)
    if(write) reads.clear()
  }
  const answer=context.answers[cursor++]
  if(!answer) throw {request:op}
  if(key!==JSON.stringify(answer.query)) throw Error("Database requests changed during render")
  if(answer.reads) for(const read of answer.reads) reads.set(JSON.stringify(read.query),read.value)
  if(!write) reads.set(key,answer.value)
  return answer.value
}

function migrate(up,filename) {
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
      let bound=false, readers=[]
      build({
        id:()=>add("id","integer"),
        string:key=>add(key,"string"),
        integer:key=>add(key,"integer"),
        foreignId:key=>add(key,"integer"),
        bind:()=>bound=true,
        shareWith(...ids){
          if(!ids.length || ids.length>32 || ids.some(id=>typeof id!=="string" || !/^[a-z][a-z0-9_]*$/.test(id)))
            throw Error("Use shareWith with up to 32 app IDs")
          readers=ids
        }
      })
      if(!Object.hasOwn(columns,"id")) throw Error("Table needs an id: "+name)
      if(readers.length) columns.id.readers=readers
      tables.set(name,{columns,bound})
      steps.push({op:"create",name,columns,bound})
    }},
    db:{table(name) {
      if(!tables.has(name)) throw Error("Unknown table "+name)
      return {insert(values) {
        const rows=Array.isArray(values)?values:[values]
        if(rows.length>100) throw Error("At most 100 records per insert")
        steps.push({op:"insert",name,rows})
      }}
    }}
  })
  request({op:"migrate",filename,steps})
}

const db={
  related(owner,name) {
    if(typeof owner!=="string" || !owner) throw Error("Expected an owner app ID")
    return db.table(name,owner)
  },
  table(name,owner) {
    if(!owner && !tables.has(name)) throw Error("Unknown table "+name)
    const {columns,bound}=owner?{columns:request({op:"related",owner,name})}:tables.get(name)
    const check=key=>{
      if(!Object.hasOwn(columns,key)) throw Error("Unknown column "+key)
      return key
    }
    function query(where={},order="",desc=false,limit=100,offset=0,search=null) {
      function run(op,fields={},column=order) {
        if(owner && !["count","get","sum"].includes(op)) throw Error("Related tables are read-only")
        if(["insert","update","delete"].includes(op) && event==="mount") throw Error("Write records in an event handler")
        if((op==="update"||op==="delete") && !Object.keys(where).length) throw Error("Missing where clause")
        for(const key of Object.keys(fields)) check(key)
        const statement={op,name,where,order:column,desc,limit,offset,fields,search}
        if(owner) statement.owner=owner
        if(bound && JSON.stringify(state[name])!==JSON.stringify(request({op:"bound",name})))
          request({op:"sync",name,rows:state[name]})
        const result=request(statement)
        if(bound && ["insert","update","delete"].includes(op)) state[name]=request({op:"bound",name})
        return result
      }
      function find(id){
        // After two distinct point reads, let SQLite supply a bounded
        // snapshot of a small lookup table. Keep filtered queries, bound
        // state and invalid IDs on the normal validated path.
        if(!owner && !bound && !Object.keys(where).length && !search && !order && !offset &&
          (columns.id.type==="integer"?Number.isSafeInteger(id):typeof id==="string" && id.length<=1024)){
          if(!lookups.has(name)) lookups.set(name,{first:id})
          const cache=lookups.get(name)
          if(cache.rows) return cache.rows.get(id)
          if(cache.first!==id && !cache.attempted){
            cache.attempted=true
            const result=request({op:"get",name,where:{id},order:"",desc:false,limit:1,offset:0,fields:{},search:null,lookup:true})
            if(Array.isArray(result)) return result[0]
            cache.rows=new Map(result.batch.map(row=>[row.id,row]))
            return cache.rows.get(id)
          }
        }
        return query({...where,id},order,desc,1,offset,search).get()[0]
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
        find,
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

// Restore definitions from SQLite without executing old callbacks.
if(context.files?.some(([key])=>key.startsWith("migrations/"))) {
  const files=new Map(context.files)
  const done=new Set()
  const catalog=request({op:"catalog",now:context.answers?.length?context.answers[0].query.now:Date.now()})
  for(const row of catalog.runs) done.add(row.filename)
  for(const {name,definition,bound} of catalog.tables) {
    const columns=JSON.parse(definition)
    tables.set(name,{columns,bound})
  }
  const names=[...files.keys()].filter(k=>k.startsWith("migrations/")).map(k=>k.slice(11)+".js")
  for(const filename of names.sort()) {
    if(done.has(filename)) continue
    const stem=filename.slice(0,-3)
    migrate(files.get("migrations/"+stem),filename)
  }
  for(const [name,table] of tables) {
    if(!table.bound) continue
    const rows=request({op:"bound",name})
    state[name]??=rows
  }
}
