---
title: dialog
---
# dialog

Click the backdrop, press Escape or use × to close. Set `.dismissible(false)` to ignore backdrop clicks. Style the trigger with `.variant("primary")` or `.size("small")`. The body scrolls independently of the footer. Add optional actions with `.primary(ui.button("Save").onClick(save)).secondary("Cancel")`. The secondary action can also be a button. `actionsAlign` accepts `right` (default), `left` or `split` for opposite edges. Footer actions close the dialog after required fields and confirmations pass. Bound fields update immediately; for cancelable edits, bind inputs to draft fields and copy them on submit.

<iframe title="Interactive dialog playground" src="../../assets/live/preview.html?dialog" loading="lazy" style="display:block;width:100%;height:884px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/dialog.js
```

## Modifiers

Type a dot after `ui.dialog(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.height(…)`, `.gap(…)`, `.title(…)`, `.dismissible(…)`, `.variant(…)`, `.size(…)`, `.primary(…)`, `.secondary(…)`, `.actionsAlign(…)`.

## Snapshot schema

**dialog** · Nonempty array of nodes; `label` names the trigger. Optional `title` overrides the heading.

### Detail

```json
{
  "dialog": [
    {
      "text": "Submit this draft for review? Your team will be notified."
    }
  ],
  "label": "Review draft",
  "title": "Submit for review",
  "height": 82,
  "actionsAlign": "right",
  "secondary": "Cancel",
  "primary": {
    "button": "Submit",
    "onClick": {
      "toast": "Draft submitted"
    }
  }
}
```

[Page source](/assets/pages/dialog.js) · [Native fixture](/assets/scenes/dialog.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
