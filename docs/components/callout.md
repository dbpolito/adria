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

Type a dot after `ui.callout(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.tone(…)`, `.align(…)`.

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
