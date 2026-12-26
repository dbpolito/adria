---
title: delta
---
# delta

A leading minus sign turns the value pink. Other changes use mint.

<iframe title="Interactive delta playground" src="../../assets/live/preview.html?delta" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/delta.js
```

## Modifiers

Type a dot after `ui.delta(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.label(…)`, `.pad(…)`, `.radius(…)`.

## Snapshot schema

**delta** · String with optional state templates

### Detail

```json
{
  "delta": "-8.2%",
  "label": "Revenue"
}
```

[Page source](/assets/pages/delta.js) · [Native fixture](/assets/scenes/delta.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
