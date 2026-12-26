---
title: sidebar
---
# sidebar

Select a side item to display its child. Indices start at zero. Below `breakpoint` the choices move above the content.

<iframe title="Interactive sidebar playground" src="../../assets/live/preview.html?sidebar" loading="lazy" style="display:block;width:100%;height:499px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/sidebar.js
```

Adria loads [sidebar.state.json](/assets/pages/sidebar.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.sidebar(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.gap(…)`, `.color(…)`, `.bind(…)`, `.options(…)`, `.breakpoint(…)`.

## Snapshot schema

**sidebar** · 1–20 child views, matching `options` labels and numeric `bind`

### Widget state

```json
{
  "tab": 0
}
```

### Detail

```json
{
  "sidebar": [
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

[Page source](/assets/pages/sidebar.js) · [Native fixture](/assets/scenes/sidebar.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
