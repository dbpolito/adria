---
title: split
---
# split

Drag the divider to set the left pane percentage (20–80). Below `breakpoint` both panes stack.

<iframe title="Interactive split playground" src="../../assets/live/preview.html?split" loading="lazy" style="display:block;width:100%;height:580px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/split.js
```

Adria loads [split.state.json](/assets/pages/split.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.split(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.gap(…)`, `.bind(…)`, `.breakpoint(…)`, `.height(…)`, `.color(…)`.

## Snapshot schema

**split** · Two nodes and numeric `bind`

### Widget state

```json
{
  "ratio": 40
}
```

### Detail

```json
{
  "split": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "bind": "ratio"
}
```

[Page source](/assets/pages/split.js) · [Native fixture](/assets/scenes/split.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
