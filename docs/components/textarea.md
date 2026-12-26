---
title: textarea
---
# textarea

Edit plain multiline text. Click the native launcher shown here. Apply to update the field.

<iframe title="Interactive textarea playground" src="../../assets/live/preview.html?textarea" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.

## Run in Adria

```sh
./adria --page docs/assets/pages/textarea.js
```

Adria loads [textarea.state.json](/assets/pages/textarea.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.textarea(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`.

## Snapshot schema

**textarea** · Name of a string state field

### Widget state

```json
{
  "value": "Review the proposal"
}
```

### Detail

```json
{
  "textarea": "value",
  "label": "textarea"
}
```

[Page source](/assets/pages/textarea.js) · [Native fixture](/assets/scenes/textarea.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Native panels and all components](index.md)
