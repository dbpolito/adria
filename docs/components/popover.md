---
title: popover
---
# popover

Open custom content beside the trigger. Escape or a click outside closes it. [Dropdown](dropdown.md) and [select](select.md) share this positioning and dismissal behavior.

<iframe title="Interactive popover playground" src="../../assets/live/preview.html?popover" loading="lazy" style="display:block;width:100%;height:796px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/popover.js
```

Adria loads [popover.state.json](/assets/pages/popover.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.popover(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.height(…)`, `.gap(…)`, `.variant(…)`, `.size(…)`.

## Snapshot schema

**popover** · Nonempty array of nodes; `label` names the trigger

### Widget state

```json
{
  "reportName": "December sales"
}
```

### Detail

```json
{
  "popover": [
    {
      "text": "Rename report",
      "size": "title"
    },
    {
      "input": "reportName",
      "hint": "Report name"
    },
    {
      "button": "Save",
      "variant": "primary",
      "onClick": {
        "toast": "Saved"
      }
    }
  ],
  "label": "Report options",
  "height": 160
}
```

[Page source](/assets/pages/popover.js) · [Native fixture](/assets/scenes/popover.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
