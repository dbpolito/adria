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

## Modifiers

Type a dot after `ui.drawer(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.height(points)` | Set the height in points (48–1000). |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.title(text)` | Override the panel heading independently of the trigger label. |
| `.dismissible(boolean)` | Pass false to ignore backdrop clicks. Escape and the close button still work. |
| `.variant(style)` | Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.icon(name)` | Leading [Lucide](https://lucide.dev/icons/) icon, e.g. `"lucide:plus"` or `"lucide:save"`. |
| `.trailingIcon(name)` | Icon after the label, e.g. `"lucide:arrow-right"`. |
| `.panelWidth(points)` | Preferred width from 200 to 1200 points, capped by the viewport. |
| `.confirmDiscard(message)` | Ask before canceling changed edits. Confirming restores the widget state from when the panel opened. |
| `.primary(button)` | Place a button in the main footer position. Defaults to the primary variant. |
| `.secondary(buttonOrLabel)` | Pass a button or a label for a simple dismiss action. |
| `.actionsAlign(position)` | Set footer alignment to right (default), left or split. |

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
      "label": "Project name",
      "description": "Use a short name your team will recognize."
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
