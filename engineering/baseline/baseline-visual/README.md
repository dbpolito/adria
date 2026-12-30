# Customers visual baseline

Linux desktop and standalone WASM, captured from the existing builds on
2026-12-30. Each column follows one uninterrupted run. Open the WebPs at
their original size to compare text, wrapping and focus.

| Step | Linux 470×790 | Linux 1080×790 | WASM 470×790 | WASM 1080×790 |
| --- | --- | --- | --- | --- |
| Initial fit | [Workspace](desktop-470-workspace.webp) | [Workspace](desktop-1080-workspace.webp) | [Workspace](wasm-470-workspace.webp) | [Workspace](wasm-1080-workspace.webp) |
| Drag background right | [Pan](desktop-470-pan.webp) | [Pan](desktop-1080-pan.webp) | [Pan](wasm-470-pan.webp) | [Pan](wasm-1080-pan.webp) |
| Click first card | [Customers](desktop-470-app.webp) | [Customers](desktop-1080-app.webp) | [Customers](wasm-470-app.webp) | [Customers](wasm-1080-app.webp) |
| + Company, focus Company, type `draft` | [Dialog](desktop-470-dialog.webp) | [Dialog](desktop-1080-dialog.webp) | [Dialog](wasm-470-dialog.webp) | [Dialog](wasm-1080-dialog.webp) |
| Escape, focus Search, type `arbz`, Backspace | [Filter](desktop-470-filter.webp) | [Filter](desktop-1080-filter.webp) | [Filter](wasm-470-filter.webp) | [Filter](wasm-1080-filter.webp) |
| Tab | [Focus](desktop-470-tab.webp) | [Focus](desktop-1080-tab.webp) | [Focus](wasm-470-tab.webp) | [Focus](wasm-1080-tab.webp) |
| Wheel down | [Wheel](desktop-470-wheel.webp) | [Wheel](desktop-1080-wheel.webp) | [Wheel](wasm-470-wheel.webp) | [Wheel](wasm-1080-wheel.webp) |
| Enter | [Revenue](desktop-470-enter.webp) | [Revenue](desktop-1080-enter.webp) | [Revenue](wasm-470-enter.webp) | [Revenue](wasm-1080-enter.webp) |

## Observations

- All four runs moved the cards right after a 40 px drag on empty canvas.
  Desktop kept three cards in a row (37% narrow, 89% wide). The standalone
  demo arranged two above one (56%, 100%). Both showed titles at narrow
  width and widget summaries at wide width.
- Customers initially showed 8 companies, $97,800 pipeline, 4 active and
  rows 1–6 of 8. At 470 px, Arbor Studio wrapped on desktop and stayed on
  one line in WASM. The WASM dialog's **Add company** label appears clipped
  at both ends at both widths.
- The dialog showed `draft` and a value of 12. Escape dismissed it. Search
  then showed `arb`, with Arbor Studio as the only match and the company
  count still 8. No submission or persistence check was performed.
- Tab gave Revenue report a visible outline in WASM. Desktop lost the
  Search caret without an equally clear link outline. Wheel down at
  (200, 420), three X11 button-5 clicks or a browser delta of 300, produced
  no visible content displacement. The filtered page fits; scrolling
  through overflow remains untested. Enter opened Revenue overview in all
  four runs, confirming where keyboard focus went.

## Repeat

From the repository root with `./adria` and `site-demo/` already built:

```sh
node scripts/baseline-visual/capture.mjs /tmp/adria-visual-review
```

Pass `desktop`, `wasm` or a single prefix such as `wasm-470` as the second
argument to restrict the run. Omitting the output directory creates a new
temporary directory. The script checks frame dimensions and browser errors. Review each
step visually; coordinates and settling delays assume the current layout
and a responsive machine. Caret blink, fonts and graphics drivers can vary.

Requires Node (26.13 here), Xvfb, xdotool, ImageMagick 7 (`import` and
`magick`), a Vulkan driver (Mesa lavapipe here), agent-browser (0.45.1)
and Chromium. For unpacked tools, set `PATH`, `LD_LIBRARY_PATH` and
`VK_DRIVER_FILES` to the corresponding bin, lib and lavapipe ICD JSON.
Use a fresh browser session: the script opens and closes the current
`OPENCODE_SESSION_ID` or uses a process-specific name outside OpenCode.
Headed Chromium on a private Xvfb with `--webgpu` captured the panel and
icons; headless captures here omitted graphics layers.

The script selects Customers, Revenue overview and Product roadmap from
`site-demo/workspace.json`, placing them at x = 0, 400 and 800, y = 0,
scale 0.5. Desktop imports the board into a fresh temporary workspace per
width. A loopback server serves the same board in the original demo
envelope with its database migrations and showcase settings. Neither path
uses an account. Connected WASM, physical touch and trackpad gestures are
outside this run.

Build fingerprints (SHA-256 prefixes): `adria` `22b5cbeea484`,
`workspace.json` `f6c35da7fd8a`, `surface.wasm` `e1ea1b67d81b`,
`worker.wasm` `eda12389ed13`.
