---
title: text
---
# text

Use `.size("title")` for headings. Other sizes are `small`, `body` and `display`. Title and display default to medium weight. Adjust `weight`, `align` and `color` as needed. `ui.text(amount).format("currency")` formats numbers in PsychoScript.

<iframe title="Interactive text playground" src="../../assets/live/preview.html?text" loading="lazy" style="display:block;width:100%;height:634px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/text.js
```

## Modifiers

Type a dot after `ui.text(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.size(size)` | Choose small, body, title or display. |
| `.weight(weight)` | Choose regular or medium. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.align(position)` | Choose start, center or end. |
| `.format(format)` | Use currency to display a dollar amount with two decimals. |

## Snapshot schema

**text** · String with optional state templates

### Detail

```json
{
  "column": [
    {
      "text": "Quarterly revenue",
      "size": "title"
    },
    {
      "text": "$48,300",
      "size": "display"
    },
    {
      "text": "Updated 12 minutes ago",
      "size": "small",
      "color": "muted"
    },
    {
      "text": "“Make the next step clear.”",
      "size": "title",
      "weight": "regular"
    }
  ]
}
```

[Page source](/assets/pages/text.js) · [Native fixture](/assets/scenes/text.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
