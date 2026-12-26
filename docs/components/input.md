---
title: input
---
# input

Edit a single line. `hint` appears when empty. Return runs `onSubmit`. To search, bind a table’s `filter` to the same field. Try typing “Pine”.

<iframe title="Interactive input playground" src="../../assets/live/preview.html?input" loading="lazy" style="display:block;width:100%;height:670px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/input.js
```

Adria loads [input.state.json](/assets/pages/input.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.input(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.hint(…)`, `.onChange(…)`, `.onSubmit(…)`.

## Snapshot schema

**input** · Name of a string state field

Accepts one `onChange` action. Also accepts one `onSubmit` action.

### Widget state

```json
{
  "query": ""
}
```

### Detail

```json
{
  "column": [
    {
      "input": "query",
      "hint": "Search accounts…"
    },
    {
      "table": [
        [
          "Account",
          "City"
        ],
        [
          "Pine",
          "Oslo"
        ],
        [
          "Halo",
          "Lima"
        ]
      ],
      "filter": "query"
    }
  ]
}
```

[Page source](/assets/pages/input.js) · [Native fixture](/assets/scenes/input.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
