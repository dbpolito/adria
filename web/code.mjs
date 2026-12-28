import {EditorState} from '@codemirror/state'
import {EditorView,keymap,lineNumbers,highlightActiveLine,highlightActiveLineGutter} from '@codemirror/view'
import {defaultKeymap,history,historyKeymap} from '@codemirror/commands'
import {javascript} from '@codemirror/lang-javascript'
import {HighlightStyle,syntaxHighlighting,bracketMatching,syntaxTree} from '@codemirror/language'
import {autocompletion,snippet} from '@codemirror/autocomplete'
import {modifiers,pageModifiers} from '../scripts/modifiers.js'
import {modifierHelp} from '../scripts/modifier-help.js'
import {tags as t} from '@lezer/highlight'
import {formatScript} from './format.mjs'

export const colors=HighlightStyle.define([
  {tag:[t.keyword,t.modifier],color:'var(--accent)'},
  {tag:[t.string,t.regexp],color:'var(--string)'},
  {tag:[t.number,t.bool,t.null],color:'var(--number)'},
  {tag:[t.propertyName,t.attributeName],color:'var(--property)'},
  {tag:[t.function(t.propertyName),t.function(t.variableName),t.className],color:'var(--call)'},
  {tag:t.operator,color:'var(--operator)'},
  {tag:t.comment,color:'var(--muted)',fontStyle:'italic'},
  {tag:t.punctuation,color:'var(--muted)'}
])

const methods={...modifiers,component:[],records:[],page:pageModifiers,accordionGroup:modifiers.column,emptyState:modifiers.card,
  draggable:[],sortable:['key','id','group','header','width','height','itemHeight','onMove'],
  dropZone:['key','id','group','header','width','height','itemHeight','onDrop'],
  form:[...modifiers.column,'onSubmit'],decimal:modifiers.number,breadcrumbs:modifiers.row,kbd:modifiers.badge,
  descriptionList:modifiers.keyValue,avatarGroup:modifiers.row,tree:modifiers.column,panels:modifiers.split,
  verticalTabs:modifiers.sidebar,notifications:[],wizard:modifiers.column,repeater:modifiers.column,
  tagsInput:modifiers.column,commandPalette:modifiers.column,resourceTable:[],pages:[],routes:[],route:['title','onLeave','child'],
  searchSelect:modifiers.column,notice:modifiers.card,datePresets:modifiers.buttonGroup,
  dashboard:modifiers.column,resourceList:modifiers.column,resourceDetail:modifiers.column,settings:modifiers.column,
  masterDetail:modifiers.split,editor:modifiers.column,workspace:modifiers.sidebar}
const constructors=Object.keys(methods).map(label=>({
  label,type:'function',detail:'ui',apply:snippet(label==='page'?'page()':label+'(${})')
}))

// Follow the receiver of each call, skipping nested arguments and callbacks.
export function completeModifier(context) {
  const word=context.matchBefore(/\.\w*$/)
  if(!word) return null
  const {state}=context
  const dot=syntaxTree(state).resolveInner(word.from+1,-1)
  if(dot.name!=='.' || dot.parent?.name!=='MemberExpression') return null
  let call=dot.parent.firstChild
  if(call.name==='VariableName' && state.sliceDoc(call.from,call.to)==='ui'){
    return {from:word.from+1,options:constructors,validFor:/^\w*$/}
  }
  const used=new Set()
  while(call?.name==='CallExpression'){
    const member=call.firstChild
    if(member?.name!=='MemberExpression' || member.lastChild.name!=='PropertyName') return null
    const name=state.sliceDoc(member.lastChild.from,member.lastChild.to)
    const renderer=call.lastChild?.getChild(',')!=null
    call=member.firstChild
    if(call.name==='VariableName' && state.sliceDoc(call.from,call.to)==='ui'){
      if(!Object.hasOwn(methods,name)) return null
      const fields=name==='virtualList' && renderer ? ['key','header','height','itemHeight'] :
        name==='sortable' && !renderer ? modifiers.kanban : methods[name]
      const options=fields.filter(key=>!used.has(key) || name==='route' && key==='child').map(label=>({
        label,type:'method',detail:`ui.${name}`,info:modifierHelp(name,label)?.[1],apply:snippet(label+'(${})')
      }))
      return {from:word.from+1,options,validFor:/^\w*$/}
    }
    used.add(name)
  }
  return null
}

export function createEditor(parent,run) {
  const extensions=[
    javascript(),syntaxHighlighting(colors),lineNumbers(),history(),
    autocompletion({override:[completeModifier]}),
    highlightActiveLine(),highlightActiveLineGutter(),bracketMatching(),
    EditorView.lineWrapping,EditorState.tabSize.of(2),
    EditorView.contentAttributes.of({'aria-label':'PsychoScript source',spellcheck:'false'}),
    keymap.of([{key:'Mod-Enter',run:()=>{run();return true}},...defaultKeymap,...historyKeymap])
  ]
  const view=new EditorView({parent,extensions})
  return {
    get value(){return view.state.doc.toString()},
    set value(doc){view.setState(EditorState.create({doc,extensions}))},
    async format(){
      const {doc,selection}=view.state
      const {text,cursor}=await formatScript(doc.toString(),selection.main.head)
      if(view.state.doc!==doc || text===doc.toString()) return
      view.dispatch({changes:{from:0,to:doc.length,insert:text},
        selection:{anchor:Math.min(cursor,text.length)},scrollIntoView:true})
      view.focus()
    },
    measure:()=>view.requestMeasure(),
    destroy:()=>view.destroy()
  }
}
