---
title: toggle
---
# toggle

Press the labeled control to toggle 0 or 1.

<iframe title="Interactive toggle playground" src="../../assets/live/preview.html?toggle" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/toggle.js
```

Adria loads [toggle.state.json](/assets/pages/toggle.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.toggle(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.variant(…)`, `.onChange(…)`, `.reactive(…)`.

## Snapshot schema

**toggle** · Name of an integer state field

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
  "toggle": "value",
  "label": "Send updates",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/toggle.js) · [Native fixture](/assets/scenes/toggle.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
