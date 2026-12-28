---
title: accordion
---
# accordion

Click anywhere on the heading to expand or collapse the section. Set its binding to `1` to start open, `0` to start closed. Use `ui.accordion(content).label("Heading").bind("open")` on its own or pass multiple sections to `ui.accordionGroup(...)` for a divided list. Each section keeps its own state. For dashboard summaries add `.breakpoint(600)` to show the content without a heading at widths of 600 points and above. The narrow open state is preserved.

<iframe title="Interactive accordion playground" src="../../assets/live/preview.html?accordion" loading="lazy" style="display:block;width:100%;height:830px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/accordion.js
```

## Modifiers

Type a dot after `ui.accordion(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.bind(field)` | Name the state field used by this component. |
| `.breakpoint(points)` | Choose a width from 200 to 1800 points. Below it, show a collapsible heading. At or above it, show the contents without the heading. Resizing preserves the narrow layout’s open state. |

## Snapshot schema

**accordion** · Nonempty array of nodes and numeric `bind`

### Widget state

```json
{
  "invites": 1,
  "roles": 0,
  "access": 0
}
```

### Detail

```json
{
  "column": [
    {
      "accordion": [
        {
          "text": "Open Settings, choose Members, then select Invite.",
          "color": "muted"
        }
      ],
      "label": "How do I invite a teammate?",
      "bind": "invites"
    },
    {
      "divider": true
    },
    {
      "accordion": [
        {
          "text": "Owners and admins can change roles in Members.",
          "color": "muted"
        }
      ],
      "label": "Who can change a member’s role?",
      "bind": "roles"
    },
    {
      "divider": true
    },
    {
      "accordion": [
        {
          "text": "Yes. Choose Guest and select the projects to share.",
          "color": "muted"
        }
      ],
      "label": "Can I limit access to one project?",
      "bind": "access"
    }
  ],
  "gap": 0
}
```

[Page source](/assets/pages/accordion.js) · [Native fixture](/assets/scenes/accordion.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
