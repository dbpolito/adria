---
title: jsonViewer
---
# jsonViewer

Toggle expansion to inspect up to 250 lines of state.

<iframe title="Interactive jsonViewer playground" src="../../assets/live/preview.html?jsonviewer" loading="lazy" style="display:block;width:100%;height:638px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/jsonviewer.js
```

Adria loads [jsonviewer.state.json](/assets/pages/jsonviewer.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.jsonViewer(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.bind(field)` | Name the state field used by this component. |
| `.height(points)` | Set the height in points (48–1000). |

## Snapshot schema

**jsonViewer** · Literal "state" and numeric `bind`

### Widget state

```json
{
  "open": 1,
  "team": "Studio"
}
```

### Detail

```json
{
  "jsonViewer": "state",
  "bind": "open"
}
```

[Page source](/assets/pages/jsonviewer.js) · [Native fixture](/assets/scenes/jsonviewer.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
