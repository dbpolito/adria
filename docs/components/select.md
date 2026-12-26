---
title: select
---
# select

Open the menu and type to filter by option name. Search ignores case. Use `.searchable(false)` to hide the search field. Supply strings or groups as shown below. Filtering keeps the original zero-based index across groups, skipping headings. Research is always index 2.

<iframe title="Interactive select playground" src="../../assets/live/preview.html?select" loading="lazy" style="display:block;width:100%;height:650px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/select.js
```

Adria loads [select.state.json](/assets/pages/select.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.select(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.options(…)`, `.onChange(…)`, `.reactive(…)`, `.searchable(…)`.

## Snapshot schema

**select** · Name of an integer state field. Use 1–20 strings or an array of groups with a `label` and a nonempty `options` array (up to 512 choices across all groups).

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
  "select": "team",
  "options": [
    {
      "label": "Product",
      "options": [
        "Design",
        "Engineering"
      ]
    },
    {
      "label": "Insights",
      "options": [
        "Research",
        "Analytics"
      ]
    }
  ],
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/select.js) · [Native fixture](/assets/scenes/select.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
