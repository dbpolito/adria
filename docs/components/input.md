---
title: input
---
# input

Edit a single line. `hint` appears when empty. Return runs `onSubmit`. To search, bind a table’s `filter` to the same field. Try typing “Pine”.

<iframe title="Interactive input playground" src="../../assets/live/preview.html?input" loading="lazy" style="display:block;width:100%;height:736px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/input.js
```

## Modifiers

Type a dot after `ui.input(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.description(text)` | Show help below the control. Supports {field} templates. |
| `.error(message)` | Replace the description with inline feedback. An empty string restores help. Validate separately. |
| `.hint(text)` | Placeholder for an empty value. |
| `.prefix(text)` | Fixed text before the value, such as https://. Up to 48 bytes. |
| `.suffix(text)` | Fixed text after the value, such as kg. Up to 48 bytes. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.icon(name)` | Leading [Lucide](https://lucide.dev/icons/) icon, e.g. `"lucide:plus"` or `"lucide:save"`. |
| `.readOnly(boolean)` | Display the bound value without an editor. |
| `.copyable(boolean)` | Show a Copy action for the current value without units. |
| `.required(message)` | Require a value in ui.form. Optionally supply a custom error message. |
| `.validate(check)` | In ui.form, return an error string or an empty string for the bound value. |
| `.onChange(action)` | Run after the binding changes. |
| `.onSubmit(action)` | Run on Return with the current field value in state. |
| `.clearable(boolean)` | Show a clear button when the input contains text. |
| `.email()` | Check for a simple email address on form submission. |
| `.maxLength(count)` | Reject longer values when the form is submitted. |
| `.shortcut(letter)` | Focus an input with Ctrl/Command + Shift + letter. Buttons use the letter alone while the menu is open or the button is focused. |

## Snapshot schema

**input** · Name of a string state field

Accepts one `onChange` action. Also accepts one `onSubmit` action.

### Widget state

```json
{
  "query": ""
}
```

### Detail

```json
{
  "column": [
    {
      "input": "query",
      "hint": "Search accounts…",
      "description": "Search by company or city."
    },
    {
      "table": [
        [
          "Account",
          "City"
        ],
        [
          "Pine",
          "Oslo"
        ],
        [
          "Halo",
          "Lima"
        ]
      ],
      "filter": "query"
    }
  ]
}
```

[Page source](/assets/pages/input.js) · [Native fixture](/assets/scenes/input.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
