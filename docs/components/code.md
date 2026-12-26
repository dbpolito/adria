---
title: code
---
# code

Render monospaced source. Braces remain literal.

<iframe title="Interactive code playground" src="../../assets/live/preview.html?code" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/code.js
```

## Modifiers

Type a dot after `ui.code(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.size(…)`, `.align(…)`.

## Snapshot schema

**code** · Literal string ≤2,048 bytes

### Detail

```json
{
  "code": "const total = hours * rate"
}
```

[Page source](/assets/pages/code.js) · [Native fixture](/assets/scenes/code.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
