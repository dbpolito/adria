---
title: radio
---
# radio

Choose one option. The field stores its zero-based index.

<iframe title="Interactive radio playground" src="../../assets/live/preview.html?radio" loading="lazy" style="display:block;width:100%;height:500px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/radio.js
```

Adria loads [radio.state.json](/assets/pages/radio.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.radio(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.options(…)`, `.onChange(…)`, `.reactive(…)`.

## Snapshot schema

**radio** · Name of an integer state field. Required `options`: 1–20 strings.

Accepts one `onChange` action.

### Widget state

```json
{
  "team": 1
}
```

### Detail

```json
{
  "radio": "team",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ],
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/radio.js) · [Native fixture](/assets/scenes/radio.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
