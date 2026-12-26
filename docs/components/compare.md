---
title: compare
---
# compare

Compare two images side by side. Click the native launcher shown here. Only approved filenames enter state.

<iframe title="Interactive compare playground" src="../../assets/live/preview.html?compare" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.

## Run in Adria

```sh
./adria --page docs/assets/pages/compare.js
```

Adria loads [compare.state.json](/assets/pages/compare.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.compare(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`.

## Snapshot schema

**compare** · Name of a string state field

### Widget state

```json
{
  "value": ""
}
```

### Detail

```json
{
  "compare": "value",
  "label": "compare"
}
```

[Page source](/assets/pages/compare.js) · [Native fixture](/assets/scenes/compare.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Native panels and all components](index.md)
