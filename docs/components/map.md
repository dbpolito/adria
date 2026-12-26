---
title: map
---
# map

Pan Apple Maps and approve the center as latitude,longitude. Apple supplies map tiles. Click the native launcher shown here. Apply to update the field.

<iframe title="Interactive map playground" src="../../assets/live/preview.html?map" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.

## Run in Adria

```sh
./adria --page docs/assets/pages/map.js
```

Adria loads [map.state.json](/assets/pages/map.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.map(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`.

## Snapshot schema

**map** · Name of a string state field

### Widget state

```json
{
  "value": "37.7749,-122.4194"
}
```

### Detail

```json
{
  "map": "value",
  "label": "map"
}
```

[Page source](/assets/pages/map.js) · [Native fixture](/assets/scenes/map.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Native panels and all components](index.md)
