---
title: network
---
# network

Use [x,y,neighborIndex,…] with zero-based links. Drag to inspect with numeric `bind`.

<iframe title="Interactive network playground" src="../../assets/live/preview.html?network" loading="lazy" style="display:block;width:100%;height:632px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/network.js
```

Adria loads [network.state.json](/assets/pages/network.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.network(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.height(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**network** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "network": [
    [
      10,
      18,
      1
    ],
    [
      22,
      35,
      2
    ],
    [
      32,
      8,
      0
    ]
  ],
  "bind": "sample"
}
```

[Page source](/assets/pages/network.js) · [Native fixture](/assets/scenes/network.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
