---
title: kpi
---
# kpi

Pair a large value with an optional `label`.

<iframe title="Interactive kpi playground" src="../../assets/live/preview.html?kpi" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/kpi.js
```

## Modifiers

Type a dot after `ui.kpi(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.pad(…)`, `.radius(…)`, `.format(…)`.

## Snapshot schema

**kpi** · String with optional state templates

### Detail

```json
{
  "kpi": "$48,300",
  "label": "Revenue"
}
```

[Page source](/assets/pages/kpi.js) · [Native fixture](/assets/scenes/kpi.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
