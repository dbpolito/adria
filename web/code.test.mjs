import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {javascriptLanguage} from '@codemirror/lang-javascript'
import {highlightTree} from '@lezer/highlight'
import {colors,completeModifier} from './code.mjs'
import {CompletionContext} from '@codemirror/autocomplete'
import {EditorState} from '@codemirror/state'
import {formatScript} from './format.mjs'
import {components,modifiers} from '../scripts/primitives.js'

const catalog=JSON.parse(readFileSync('docs/assets/live/catalog.json'))

function names(doc){
  const state=EditorState.create({doc,extensions:[javascriptLanguage]})
  const result=completeModifier(new CompletionContext(state,doc.length,false))
  return result?.options.map(item=>item.label) ?? []
}

test('the editor offers every component and its registered modifiers',()=>{
  const constructors=names('ui.')
  for(const key of components){
    assert.ok(constructors.includes(key),key)
    assert.deepEqual(names(`ui.${key}(value).`),modifiers[key],key)
  }
  assert.ok(constructors.includes('page'))
  assert.ok(names('ui.sortable(tasks, render).').includes('onMove'))
  assert.ok(names('ui.sortable("tasks").').includes('bind'))
  assert.ok(names('ui.virtualList(tasks, task => ui.text(task.name)).').includes('itemHeight'))
  assert.ok(names('ui.dropZone("done").').includes('onDrop'))
  assert.ok(names('ui.page().title("Sales").').includes('detail'))
  assert.ok(names('ui.toolbar("Orders", ui.button("Add")).').includes('overflow'))
  assert.ok(names('ui.masterDetail(list, detail, "ratio").sidebarWidth(300).').includes('mobile'))
  assert.ok(constructors.includes('routes'))
  assert.deepEqual(names('ui.route("accounts", Accounts).'),['title','onLeave','child'])
  assert.deepEqual(names('ui.route("accounts", Accounts).title("List").child(ui.route("edit", Edit)).'),['onLeave','child'])
})

test('modifier suggestions follow the receiver and omit used methods',()=>{
  const button=names('ui.button("Greet").color("accent")\n  .on')
  assert.ok(button.includes('onClick'))
  assert.ok(!button.includes('color') && !button.includes('onSubmit'))
  const row=names('ui.row(ui.text("Label"), ui.input("name")).')
  assert.ok(row.includes('gap') && !row.includes('hint'))
  assert.ok(names('ui.input("name").').includes('onSubmit'))
  assert.ok(names('ui.dialog(ui.text("Send now?")).').includes('primary'))
  assert.ok(names('ui.drawer(ui.text("Details")).').includes('dismissible'))
  assert.ok(names('ui.').includes('accordionGroup'))
  assert.deepEqual(names('ui.accordionGroup(item).'),modifiers.column)
  assert.ok(names('ui.select("team").').includes('options'))
  assert.ok(names('ui.select("team").').includes('searchable'))
  assert.ok(names('ui.dateTimePicker("start").').includes('onChange'))
  for(const other of ['other.button("Save").','// ui.text(name).','ui.unknown("Send").','state.']){
    assert.deepEqual(names(other),[])
  }
})

test('PsychoScript highlights keywords, calls, strings, and numbers distinctly',()=>{
  const source=catalog.button.widgets[0].program
  const tokens=new Map()
  highlightTree(javascriptLanguage.parser.parse(source),colors,(start,end,style)=>{
    tokens.set(source.slice(start,end),style)
  })
  const styles=['export','button','"Clicks: "','101'].map(token=>tokens.get(token))
  assert.ok(styles.every(Boolean))
  assert.equal(new Set(styles).size,styles.length)
})

test('Format preserves published examples and expands compact edits',async()=>{
  for(const {widgets:[page]} of Object.values(catalog)){
    assert.equal((await formatScript(page.program)).text,page.program,page.id)
  }
  const source='export default function Demo({ui,state}){return ui.text(state.value)}'
  const {text,cursor}=await formatScript(source,source.indexOf('text'))
  assert.match(text,/\n  return ui\.text\(state\.value\)/)
  assert.equal(text.slice(cursor,cursor+4),'text')
  await assert.rejects(formatScript('return ui.button('))
})
