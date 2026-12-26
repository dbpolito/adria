---
title: tabs
---
# tabs

Select a horizontal tab to display its child. Indices start at zero.

<iframe title="Interactive tabs playground" src="../../assets/live/preview.html?tabs" loading="lazy" style="display:block;width:100%;height:488px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/tabs.js
```

Adria loads [tabs.state.json](/assets/pages/tabs.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.tabs(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.gap(…)`, `.color(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**tabs** · 1–20 child views, matching `options` labels and numeric `bind`

### Widget state

```json
{
  "tab": 0
}
```

### Detail

```json
{
  "tabs": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "bind": "tab",
  "options": [
    "Overview",
    "Updates"
  ]
}
```

[Page source](/assets/pages/tabs.js) · [Native fixture](/assets/scenes/tabs.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
