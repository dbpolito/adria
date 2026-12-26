---
title: appShell
---
# appShell

Place a narrow leading pane beside the main content. Below `breakpoint` they stack.

<iframe title="Interactive appShell playground" src="../../assets/live/preview.html?appshell" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/appshell.js
```

## Modifiers

Type a dot after `ui.appShell(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.gap(…)`, `.breakpoint(…)`.

## Snapshot schema

**appShell** · Exactly two nodes

### Detail

```json
{
  "appShell": [
    {
      "text": "Account",
      "size": "title"
    },
    {
      "text": "Profile and preferences"
    }
  ]
}
```

[Page source](/assets/pages/appshell.js) · [Native fixture](/assets/scenes/appshell.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
