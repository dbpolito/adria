---
title: progress
---
# progress

Display a horizontal fill. Bind through a template without a percent sign.

<iframe title="Interactive progress playground" src="../../assets/live/preview.html?progress" loading="lazy" style="display:block;width:100%;height:426px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/progress.js
```

Adria loads [progress.state.json](/assets/pages/progress.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.progress(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |

## Snapshot schema

**progress** · Percentage string, 0–100

### Widget state

```json
{
  "used": 72
}
```

### Detail

```json
{
  "progress": "{used}",
  "color": "mint"
}
```

[Page source](/assets/pages/progress.js) · [Native fixture](/assets/scenes/progress.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
