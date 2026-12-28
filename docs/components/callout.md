---
title: callout
---
# callout

Choose a themed icon and color with `.tone("warning")`. Other tones are `info` (default), `error`, `success` and `neutral` (no icon). Override `color` independently. Use a neutral callout with a sender `label` for a message or `.align("center")` for an empty list. `align` accepts `start`, `center` or `end`.

<iframe title="Interactive callout playground" src="../../assets/live/preview.html?callout" loading="lazy" style="display:block;width:100%;height:940px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/callout.js
```

## Modifiers

Type a dot after `ui.callout(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.tone(level)` | Choose info, success, warning, error or neutral. |
| `.align(position)` | Choose start, center or end. |

## Snapshot schema

**callout** · String with optional state templates

### Detail

```json
{
  "column": [
    {
      "callout": "Changes stay on this device."
    },
    {
      "callout": "Two invoices need review.",
      "tone": "warning"
    },
    {
      "callout": "Enter a project name.",
      "tone": "error"
    },
    {
      "callout": "Report published.",
      "tone": "success"
    },
    {
      "callout": "Ready for review.",
      "tone": "neutral",
      "label": "Ana"
    },
    {
      "callout": "No results found",
      "tone": "neutral",
      "align": "center",
      "color": "muted"
    }
  ]
}
```

[Page source](/assets/pages/callout.js) · [Native fixture](/assets/scenes/callout.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
