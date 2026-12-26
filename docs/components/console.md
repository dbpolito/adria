---
title: console
---
# console

Run a PsychoScript expression with --scripts. Only the output field receives the serialized result.

<iframe title="Interactive console playground" src="../../assets/live/preview.html?console" loading="lazy" style="display:block;width:100%;height:562px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/console.js
```

Adria loads [console.state.json](/assets/pages/console.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.console(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.bind(…)`.

## Snapshot schema

**console** · Name of a string state field and separate string output `bind`

### Widget state

```json
{
  "query": "6 * 7",
  "result": ""
}
```

### Detail

```json
{
  "console": "query",
  "bind": "result"
}
```

[Page source](/assets/pages/console.js) · [Native fixture](/assets/scenes/console.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
