---
title: accordion
---
# accordion

Click the header to toggle the children. Start with 1 to expand. Nest accordions for branches.

<iframe title="Interactive accordion playground" src="../../assets/live/preview.html?accordion" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/accordion.js
```

Adria loads [accordion.state.json](/assets/pages/accordion.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.accordion(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`, `.gap(…)`, `.bind(…)`.

## Snapshot schema

**accordion** · Nonempty array of nodes and numeric `bind`

### Widget state

```json
{
  "open": 1
}
```

### Detail

```json
{
  "accordion": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "bind": "open",
  "label": "Workspace"
}
```

[Page source](/assets/pages/accordion.js) · [Native fixture](/assets/scenes/accordion.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
