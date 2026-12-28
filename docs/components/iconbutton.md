---
title: iconButton
---
# iconButton

Use a [Lucide](https://lucide.dev/icons/) name and give the action an accessible `.label("Bookmark")`. Register a callback with `.onClick(save)`. Use `primary` for the main action, `filled` for a softer background, or `danger` for an irreversible action. Pair `danger` with `.confirm("Delete this draft?")` when you need confirmation. `.required(["name"])` checks state before prompting.

<iframe title="Interactive iconButton playground" src="../../assets/live/preview.html?iconbutton" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

Lucide icons use the same vector paths on desktop and web. The browser uses text glyphs for legacy system symbols.

## Run in Adria

```sh
./adria --page docs/assets/pages/iconbutton.js
```

## Modifiers

Type a dot after `ui.iconButton(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.variant(style)` | Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color. |
| `.required(fields)` | Check these state fields before continuing. Empty strings and zero fail. |
| `.confirm(message)` | Prompt before running the action. Cancel leaves the action uncalled. |
| `.disabled(field)` | Block clicks when this numeric field is positive. |
| `.loading(field)` | Show Working… and block clicks when this numeric field is positive. |
| `.onClick(action)` | Run a callback, an action object or a sequence of up to 12 actions. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.label(text)` | Visible label. Use {field} to include a state value. |

## Snapshot schema

**iconButton** · Icon name ≤80 bytes without slash. Required `onClick`: action or 1–12 actions.

### Detail

```json
{
  "iconButton": "lucide:bookmark",
  "label": "Bookmark",
  "variant": "ghost",
  "onClick": {
    "toast": "Saved"
  }
}
```

[Page source](/assets/pages/iconbutton.js) · [Native fixture](/assets/scenes/iconbutton.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
