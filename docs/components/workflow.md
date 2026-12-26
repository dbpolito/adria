---
title: workflow
---
# workflow

Choose a step and drag to reposition it. Coordinates are comma-separated x,y percentages. Steps connect in option order.

<iframe title="Interactive workflow playground" src="../../assets/live/preview.html?workflow" loading="lazy" style="display:block;width:100%;height:614px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/workflow.js
```

Adria loads [workflow.state.json](/assets/pages/workflow.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.workflow(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`, `.options(…)`, `.bind(…)`.

## Snapshot schema

**workflow** · Name of a string state field, 2–20 `options` labels and numeric `bind`

### Widget state

```json
{
  "points": "15,40,50,70,85,30",
  "index": 0
}
```

### Detail

```json
{
  "workflow": "points",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ],
  "bind": "index"
}
```

[Page source](/assets/pages/workflow.js) · [Native fixture](/assets/scenes/workflow.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Graphics and all components](index.md)
