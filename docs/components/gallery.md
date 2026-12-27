---
title: gallery
---
# gallery

Preview up to nine images. Click the native launcher shown here. Only approved filenames enter state.

<iframe title="Interactive gallery playground" src="../../assets/live/preview.html?gallery" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.

## Run in Adria

```sh
./adria --page docs/assets/pages/gallery.js
```

Adria loads [gallery.state.json](/assets/pages/gallery.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.gallery(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.label(text)` | Visible label. Use {field} to include a state value. |

## Snapshot schema

**gallery** · Name of a string state field

### Widget state

```json
{
  "value": ""
}
```

### Detail

```json
{
  "gallery": "value"
}
```

[Page source](/assets/pages/gallery.js) · [Native fixture](/assets/scenes/gallery.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Native panels and all components](index.md)
