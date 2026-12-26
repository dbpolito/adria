---
title: number
---
# number

Use min and max to constrain the integer. Return runs `onSubmit`.

<iframe title="Interactive number playground" src="../../assets/live/preview.html?number" loading="lazy" style="display:block;width:100%;height:476px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/number.js
```

Adria loads [number.state.json](/assets/pages/number.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.number(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.hint(…)`, `.min(…)`, `.max(…)`, `.onChange(…)`, `.onSubmit(…)`, `.reactive(…)`.

## Snapshot schema

**number** · Name of an integer state field

Accepts one `onChange` action. Also accepts one `onSubmit` action.

### Widget state

```json
{
  "value": 5
}
```

### Detail

```json
{
  "number": "value",
  "label": "Seats",
  "onSubmit": {
    "toast": "Accepted"
  }
}
```

[Page source](/assets/pages/number.js) · [Native fixture](/assets/scenes/number.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
