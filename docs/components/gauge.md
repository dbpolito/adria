---
title: gauge
---
# gauge

Display a gauge. Bind through a template without a percent sign.

<iframe title="Interactive gauge playground" src="../../assets/live/preview.html?gauge" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/gauge.js
```

Adria loads [gauge.state.json](/assets/pages/gauge.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.gauge(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.height(points)` | Set the height in points (48–1000). |

## Snapshot schema

**gauge** · Percentage string, 0–100

### Widget state

```json
{
  "used": 72
}
```

### Detail

```json
{
  "gauge": "{used}",
  "color": "mint"
}
```

[Page source](/assets/pages/gauge.js) · [Native fixture](/assets/scenes/gauge.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
