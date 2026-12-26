---
title: video
---
# video

Play a local video. Click the native launcher shown here. Only approved filenames enter state.

<iframe title="Interactive video playground" src="../../assets/live/preview.html?video" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.

## Run in Adria

```sh
./adria --page docs/assets/pages/video.js
```

Adria loads [video.state.json](/assets/pages/video.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.video(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`.

## Snapshot schema

**video** · Name of a string state field

### Widget state

```json
{
  "value": ""
}
```

### Detail

```json
{
  "video": "value",
  "label": "video"
}
```

[Page source](/assets/pages/video.js) · [Native fixture](/assets/scenes/video.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Native panels and all components](index.md)
