import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { entries } from "./catalog.mjs"
import { gallerySources } from "./gallery-sources.mjs"
import { run } from "./native.mjs"

test("Visual gallery navigates the full catalog and resets the active example", async () => {
  const demos = await gallerySources()
  const program = await readFile(new URL("../examples/showcase.js", import.meta.url), "utf8")
  const sources = JSON.parse(await readFile(new URL("../examples/gallery-sources.json", import.meta.url), "utf8"))
  const initialState = JSON.parse(await readFile(new URL("../examples/showcase.state.json", import.meta.url), "utf8"))
  const page = { id: "showcase", program, initialState, state: structuredClone(initialState) }
  async function send(action) {
    const { patches } = JSON.parse(await run({ id: page.id, widgets: [page, {id:"report",state:{}}], action }))
    assert.equal(patches.length, 1)
    const [{ update, state, ...views }] = patches
    assert.equal(update, page.id)
    Object.assign(page.state, state)
    Object.assign(page, views)
  }
  const click = button => send(button.onClick.script)
  const toolbar = () => page.detail.column[0].row
  const menu = () => toolbar().find(node=>node.key==="gallery-example")
  const nav = () => toolbar().slice(2)
  const sample = () => page.detail.column.find(node => node.card).card[0]

  await send("mount")
  // Navigation and reset must work independently of the editable live state.
  delete page.state.exampleDefaults
  assert.equal(menu().select, "exampleIndex")
  assert.deepEqual(menu().options, Object.entries(Object.groupBy(entries, entry => entry.section))
    .map(([label, items]) => ({ label, options: items.map(item => item.key) })))
  const change = menu().onChange.script
  for (const [index, entry] of entries.entries()) {
    assert.equal(page.state.component, entry.key)
    assert.equal(page.state.exampleIndex, index)
    assert.equal(menu().onChange.script, change)
    assert.equal(page.preview.column[0].text, entry.section)
    const { source, initialState: initial, fields } = demos[entry.key]
    assert.deepEqual(initial, entry.state)
    assert.deepEqual(initialState.exampleDefaults[entry.key], initial)
    assert.deepEqual(fields, Object.keys(initial))
    assert.deepEqual(sources[entry.key], { source, fields })
    assert.deepEqual(Object.fromEntries(sources[entry.key].fields.map(k=>[k,page.state[k]])),initial)
    assert.equal(nav()[1].text, `${index + 1} / ${entries.length}`)
    if (entry.key === "accordion") {
      assert.deepEqual(sample().column.map(row => row.accordion ? row.bind : row.divider),
        ["invites", true, "roles", true, "access"])
    } else {
      assert.ok(Object.hasOwn(sample(), entry.detail ? Object.keys(entry.detail)[0] : entry.key), entry.key)
    }
    if (entry.key === "link") {
      assert.equal(sample().bind, "report")
      assert.equal(sample().link, "View report")
    }
    await click(nav()[2])
  }
  assert.equal(page.state.component, entries[0].key)
  await click(nav()[0])
  assert.equal(page.state.component, entries.at(-1).key)

  const choose = async key => {
    const index = entries.findIndex(entry => entry.key === key)
    page.state[menu().select] = index
    await send(change)
    assert.equal(page.state.component, key)
    assert.equal(page.state.exampleIndex, index)
    assert.equal(nav()[1].text, `${index + 1} / ${entries.length}`)
  }
  await choose("button")
  assert.equal(sample().button, "Clicks: 0")
  await click(sample())
  assert.equal(sample().button, "Clicks: 1")
  page.state.clicks = 100
  await click(sample())
  assert.equal(page.state.clicks, 0)
  await click(sample())
  await choose("buttonGroup")
  assert.equal(sample().buttonGroup[2].dropdown[0].button, "Duplicate")
  await choose("button")
  assert.equal(page.state.clicks, 0)
  await choose(entries.at(-1).key)
  await choose("select")
  assert.equal(sample().select, "team")
  const select = entries.find(entry => entry.key === "select")
  assert.deepEqual(sample().options, select.detail.options)
  page.state.team = 2
  await send(sample().onChange.script)
  assert.equal(page.state.component, "select")
  assert.equal(page.state.team, 2)
  await choose("slider")
  page.state.value = 17
  await send("mount")
  assert.equal(page.state.value, 17)
  await click(toolbar().find(node => node.key === "reset"))
  assert.equal(page.state.value, entries.find(entry => entry.key === "slider").state.value)
  page.state.value = 17
  await choose("select")
  assert.equal(page.state.team, select.state.team)
  await choose("slider")
  assert.equal(page.state.value, entries.find(entry => entry.key === "slider").state.value)
})
