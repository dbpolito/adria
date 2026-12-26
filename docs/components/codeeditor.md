---
title: codeEditor
---
# codeEditor

Edit monospaced text. The editor does not run code. Click the native launcher shown here. Apply to update the field.

<iframe title="Interactive codeEditor playground" src="../../assets/live/preview.html?codeeditor" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.

## Run in Adria

```sh
./adria --page docs/assets/pages/codeeditor.js
```

Adria loads [codeeditor.state.json](/assets/pages/codeeditor.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.codeEditor(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`.

## Snapshot schema

**codeEditor** · Name of a string state field

### Widget state

```json
{
  "value": "let total = 42"
}
```

### Detail

```json
{
  "codeEditor": "value",
  "label": "codeEditor"
}
```

[Page source](/assets/pages/codeeditor.js) · [Native fixture](/assets/scenes/codeeditor.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Native panels and all components](index.md)
