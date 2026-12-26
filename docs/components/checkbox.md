---
title: checkbox
---
# checkbox

Click the square or its label to toggle an independent setting between 0 and 1.

<iframe title="Interactive checkbox playground" src="../../assets/live/preview.html?checkbox" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/checkbox.js
```

Adria loads [checkbox.state.json](/assets/pages/checkbox.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.checkbox(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.onChange(…)`, `.reactive(…)`.

## Snapshot schema

**checkbox** · Name of an integer state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": 1
}
```

### Detail

```json
{
  "checkbox": "value",
  "label": "Send updates",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/checkbox.js) · [Native fixture](/assets/scenes/checkbox.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
