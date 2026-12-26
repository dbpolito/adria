---
title: rating
---
# rating

Choose one to five stars.

<iframe title="Interactive rating playground" src="../../assets/live/preview.html?rating" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/rating.js
```

Adria loads [rating.state.json](/assets/pages/rating.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.rating(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.onChange(…)`, `.reactive(…)`.

## Snapshot schema

**rating** · Name of an integer state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": 4
}
```

### Detail

```json
{
  "rating": "value",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/rating.js) · [Native fixture](/assets/scenes/rating.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
