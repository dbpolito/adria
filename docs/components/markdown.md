---
title: markdown
---
# markdown

Render lightweight line formatting for headings, lists and quotes.

<iframe title="Interactive markdown playground" src="../../assets/live/preview.html?markdown" loading="lazy" style="display:block;width:100%;height:478px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/markdown.js
```

## Modifiers

Type a dot after `ui.markdown(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**markdown** · Template string ≤2,048 bytes, ≤40 lines

### Detail

```json
{
  "markdown": "## Release notes\n- New reports\n> Local preview"
}
```

[Page source](/assets/pages/markdown.js) · [Native fixture](/assets/scenes/markdown.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
