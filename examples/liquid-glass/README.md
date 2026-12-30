# Glass widget experiment (macOS)

From the repository root with Blood 0.0.27, Metal and Xcode Command Line Tools:

```sh
sh examples/liquid-glass/build.sh
./.adria-build/lens
```

Under **Selection**, the left switch toggles blur while keeping refraction. The right
switch shifts the wallpaper and adds diagonal lines. Compare the lines just inside the rounded corners. The
chart and 7D/30D controls are Blood UI elements with sample data.

```sh
./.adria-build/lens --capture .adria-build/on.png --lines
./.adria-build/lens --capture .adria-build/off.png --lines --off
./.adria-build/lens --capture .adria-build/flat.png --flat
./.adria-build/lens --capture .adria-build/narrow.png --narrow
```

The build uses the [Adria Glass](../adria-glass/README.md) package and its pinned
stock Blood dependencies in a temporary workspace. The glass refracts a shared
wallpaper beneath the controls and activity panel. Blood draws the interactive
foreground. Use `--smoke` or `--blood` for alternate wallpaper and glass palettes.
