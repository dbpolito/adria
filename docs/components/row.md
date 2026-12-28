---
title: row
---
# row

Arrange controls or content in equal cells. `.minWidth(120)` sets when they wrap (40–1,800, default 88). Use `.align("center")` to center them vertically. In a toolbar of text, buttons, icon buttons and selects, insert `ui.space(true)` to separate two compact groups. The second group moves below the first on narrow pages.

<iframe title="Interactive row playground" src="../../assets/live/preview.html?row" loading="lazy" style="display:block;width:100%;height:598px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/row.js
```

## Modifiers

Type a dot after `ui.row(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.minWidth(points)` | Wrap children when each would get less than this width (40–1800). |
| `.align(position)` | Choose start, center or end. |
| `.onClick(callback)` | Run an action on click. Return ui.dialog(…) to show temporary details. |

## Snapshot schema

**row** · Nonempty array of nodes

### Detail

```json
{
  "row": [
    {
      "button": "Save",
      "variant": "primary",
      "onClick": {
        "toast": "Saved"
      }
    },
    {
      "button": "Cancel",
      "variant": "subtle",
      "onClick": {
        "toast": "Cancelled"
      }
    }
  ],
  "minWidth": 135
}
```

[Page source](/assets/pages/row.js) · [Native fixture](/assets/scenes/row.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
