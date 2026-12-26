---
title: pagination
---
# pagination

Step through numeric pages. Supply the page bounds and use the value in other views.

<iframe title="Interactive pagination playground" src="../../assets/live/preview.html?pagination" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/pagination.js
```

Adria loads [pagination.state.json](/assets/pages/pagination.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.pagination(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.min(…)`, `.max(…)`, `.step(…)`.

## Snapshot schema

**pagination** · Name of an integer state field

### Widget state

```json
{
  "value": 2
}
```

### Detail

```json
{
  "pagination": "value"
}
```

[Page source](/assets/pages/pagination.js) · [Native fixture](/assets/scenes/pagination.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
