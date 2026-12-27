---
title: button
---
# button

Register a callback with `.onClick(save)`. Use `primary` for the main action, `filled` for a softer background, or `danger` for an irreversible action. Pair `danger` with `.confirm("Delete this draft?")` when you need confirmation. `.required(["name"])` checks state before prompting.

<iframe title="Interactive button playground" src="../../assets/live/preview.html?button" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/button.js
```

Adria loads [button.state.json](/assets/pages/button.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.button(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.variant(style)` | Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color. |
| `.required(fields)` | Check these state fields before continuing. Empty strings and zero fail. |
| `.confirm(message)` | Prompt before running the action. Cancel leaves the action uncalled. |
| `.disabled(field)` | Block clicks when this numeric field is positive. |
| `.loading(field)` | Show Working… and block clicks when this numeric field is positive. |
| `.onClick(action)` | Run a callback, an action object or a sequence of up to 12 actions. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.icon(name)` | Leading [Lucide](https://lucide.dev/icons/) icon, e.g. `"lucide:plus"` or `"lucide:save"`. |
| `.trailingIcon(name)` | Icon after the label, e.g. `"lucide:arrow-right"`. |
| `.submit()` | Run the enclosing form’s submit handler after validation. |
| `.shortcut(letter)` | Focus an input with Ctrl/Command + Shift + letter. Buttons use the letter alone while the menu is open or the button is focused. |

## Snapshot schema

**button** · String with optional state templates. Required `onClick`: action or 1–12 actions.

### Widget state

```json
{
  "clicks": 0
}
```

### Detail

```json
{
  "button": "Clicks: 0",
  "key": "count",
  "variant": "primary",
  "onClick": {
    "script": "onClick:count"
  }
}
```

[Page source](/assets/pages/button.js) · [Native fixture](/assets/scenes/button.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
