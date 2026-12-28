---
title: number
---
# number

Enter 12 and press Return to see an inline error. Try 5 to restore the description. The suffix stays outside the editable value. Use `min` and `max` for hard bounds; `.error()` displays feedback and leaves validation to the page.

<iframe title="Interactive number playground" src="../../assets/live/preview.html?number" loading="lazy" style="display:block;width:100%;height:600px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/number.js
```

## Modifiers

Type a dot after `ui.number(…)` in the editor for suggestions.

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
| `.min(value)` | Lower bound of the control. |
| `.max(value)` | Upper bound of the control. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |
| `.precision(digits)` | Use a string binding for decimal input. Check 0–6 fractional places on form submission. |

## Snapshot schema

**number** · Name of an integer state field

Accepts one `onChange` action. Also accepts one `onSubmit` action.

### Widget state

```json
{
  "value": 5
}
```

### Detail

```json
{
  "number": "value",
  "label": "Team size",
  "min": 1,
  "max": 100,
  "suffix": "seats",
  "description": "Your plan includes 10 seats.",
  "error": "",
  "onSubmit": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/number.js) · [Native fixture](/assets/scenes/number.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
