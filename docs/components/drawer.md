---
title: drawer
---
# drawer

Open a full-height flyout from the right. The body scrolls between the heading and optional footer. Use `primary` and `secondary` as in [dialog](dialog.md). `actionsAlign` accepts `right` (default), `left` or `split`. Backdrop clicks close the drawer by default. This example uses `.dismissible(false)` to keep the editor open. Escape, × and Cancel still close it. Inputs update their bindings immediately. Only Save copies the draft into the project name.

<iframe title="Interactive drawer playground" src="../../assets/live/preview.html?drawer" loading="lazy" style="display:block;width:100%;height:884px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/drawer.js
```

Adria loads [drawer.state.json](/assets/pages/drawer.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.drawer(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.height(…)`, `.gap(…)`, `.title(…)`, `.dismissible(…)`, `.variant(…)`, `.size(…)`, `.primary(…)`, `.secondary(…)`, `.actionsAlign(…)`.

## Snapshot schema

**drawer** · Nonempty array of nodes; `label` names the trigger and `title` overrides the panel heading.

### Widget state

```json
{
  "project": "Meridian",
  "draft": "Meridian"
}
```

### Detail

```json
{
  "drawer": [
    {
      "input": "draft",
      "label": "Project name"
    },
    {
      "text": "Use a short name your team will recognize.",
      "size": "small",
      "color": "muted"
    }
  ],
  "label": "Edit {project}",
  "title": "Edit project",
  "dismissible": false,
  "actionsAlign": "right",
  "secondary": "Cancel",
  "primary": {
    "button": "Save",
    "required": [
      "draft"
    ],
    "onClick": {
      "set": "project",
      "to": "{draft}"
    }
  }
}
```

[Page source](/assets/pages/drawer.js) · [Native fixture](/assets/scenes/drawer.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
