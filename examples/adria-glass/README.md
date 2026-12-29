# Adria Glass

A standalone macOS experiment with stock Blood 0.0.26. Run these commands from this directory on an Apple silicon Mac with Metal and the Xcode command line tools.

    sh build.sh
    ../../.adria-build/adria-glass
    ../../.adria-build/adria-glass --capture "$TMPDIR/glass.png"
    ../../.adria-build/adria-glass --capture "$TMPDIR/shift" --sweep

The last command writes 96 frames from one offscreen session. Single-frame options include --narrow, --blood, --smoke, --week, --off, --flat and --shift.

## Trying it

Shift light moves the backdrop. Disable glass switches to flat controls. Backdrop blur changes the softening independently of refraction. The top-right palette button cycles through Aurora, Smoke and Blood. Sales analytics uses example values. Create updates local feedback only.

## How it works

The lab, [UI Kit gallery](../liquid-glass/README.md) and desktop app share the [glass package](../../glass). The script stages the selected demo and renderer in a temporary workspace, runs its tests, checks and lint, then builds it with stock Blood.

- lab/main.blood and lab/widget.blood retain ordinary Blood UI layout, text, input, events and chart drawing.
- `glass/host.blood` collects visible `Scene.surfaces()` after layout, including their scroll clips. The host binds a completed Metal texture and re-encodes the UI when the external slot changes.
- `glass/mac/renderer.m` keeps a queue, cached backdrop, optional Gaussian blur and a dynamically sized pane list per window. Light animation can display the latest completed texture while one more is rendering. Layout and material changes, final animation frames and captures wait for the matching texture.
- `glass/mac/glass.metal.inc` draws the backdrop, samples sharp and blurred versions, and applies normal-based displacement, dispersion and specular lighting.

Declare a pane inside a stack before its foreground elements, for example `glass.pane(mut v,.Panel,32.0)`. The stack determines its size. Decorative surface slots reserve the high bit; the low three bits identify the material. The shader samples the module's wallpaper, so other Blood widgets and windows do not appear in refraction. Each demo opens one window. The shader checks every visible pane per pixel, so profile large scenes before adopting it in production.

To test clipping, concurrent renderer owners, animation handoff and the large pane buffer on Metal:

```sh
clang -std=c23 -fobjc-arc -framework Metal -framework Foundation -framework MetalPerformanceShaders renderer_test.m -o "$TMPDIR/glass-test"
"$TMPDIR/glass-test"
```

The external texture pattern was informed by https://github.com/cmdr-chara/blood-glass. The widget and application structure build on the Adria Lens experiment.
