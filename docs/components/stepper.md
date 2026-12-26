---
title: stepper
---
# stepper

Adjust by `step` within `min` and `max`.

<iframe title="Interactive stepper playground" src="../../assets/live/preview.html?stepper" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/stepper.js
```

Adria loads [stepper.state.json](/assets/pages/stepper.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.stepper(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.min(…)`, `.max(…)`, `.step(…)`, `.label(…)`, `.onChange(…)`, `.reactive(…)`.

## Snapshot schema

**stepper** · Name of an integer state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": 4
}
```

### Detail

```json
{
  "stepper": "value",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/stepper.js) · [Native fixture](/assets/scenes/stepper.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
