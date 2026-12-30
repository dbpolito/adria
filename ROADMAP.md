# Adria roadmap

**[v0.1.0 public preview](https://github.com/dbpolito/adria/releases/tag/v0.1.0) is available.**
Try the [showcase](https://dbpolito.github.io/adria/demo/) or [install the
desktop preview](INSTALL.md) without a compiler. Next: verify native macOS
and Windows visuals, assistive technology and touch interactions.

The [completed engine roadmap](ROADMAP-engine.md) records the original
implementation, compatibility checks and embedding experiments. Checkboxes
below distinguish features available today from work still to verify.

## Preview: desktop and browser

- [x] Share the six-group showcase, Gallery and app examples between desktop
  and standalone WASM. Check that edits survive navigation and reset on reload.
- [x] Restore group fog, sky lighting, the toolbar mark and wrapped compact
  titles on the web. Compare Linux and Chromium at 390×844 and 1440×844.
- [x] Exercise the rendered showcase in browser CI at 390 and 1280 px. Detect
  missing fog and clipped titles even when the accessibility tree is intact.
- [x] Fix the clipped **Add company** label in the [Customers dialog](engineering/baseline/baseline-visual/README.md).
  Check both widths, keyboard focus, submission and cancellation.
- [ ] Compare Linux, macOS Metal, Windows and WASM with the same examples,
  fonts, zoom and theme. Record differences in glass, shadows, animation,
  text and focus separately from desktop-only features such as Genesis.
- [x] [Test keyboard navigation](web/visual/accessibility.spec.mjs) in Chromium
  with reduced motion, including app search, input and focus after dismissal.
- [ ] Run the first-use flow with a screen reader and at increased browser zoom.
- [ ] Test touch on phones and tablets: pan, pinch, drag a task, scroll a
  form, edit with the software keyboard and return to the canvas.

## Preview: distribution

- [x] Add the [MIT license](LICENSE), [contributor guide](CONTRIBUTING.md),
  issue forms and [private vulnerability reporting](SECURITY.md).
- [x] [Rehearse builds and recovery](engineering/release-rehearsal.md)
  with a disposable workspace and verify rollback preserves records.
- [x] Create Linux x86-64 and Apple Silicon preview archives with notices
  and SHA-256 checksums. [Test the extracted packages outside the checkout](https://github.com/dbpolito/adria/actions/runs/52824024157).
- [x] Verify [downloaded packages on fresh runners](https://github.com/dbpolito/adria/actions/runs/52856428546)
  with bundled examples, a saved action and backup restoration. Check the
  Linux GUI at narrow and wide sizes. Document requirements and removal.
- [ ] Check Finder launch, Gallery, editing and persistence on a physical Mac.
- [x] Review candidate CI and dependency notices, publish `v0.1.0` with
  checksums, verify all four downloads and link them from the README and docs.

After the preview, add Homebrew and AUR recipes against versioned archives.
Offer opt-in update notifications with a link to verified release notes.

## App creation and debugging

- [x] Create apps through Genesis, MCP or CLI, duplicate and Remix examples,
  inspect source and state, and [browse app tables](app/table_view.blood).
- [ ] Let a first-time user choose a starter template, edit it and restore
  the example without touching their other apps.
- [ ] Extend [workspace bundles](GUIDE.md#checkpoints-and-portable-workspaces)
  to single-app export and import. Show dependencies and name conflicts,
  exclude records by default and require new integration grants.
- [ ] Bring browser editor completions and inline diagnostics to desktop.
  Keep a failed edit recoverable and show the last valid preview.
- [ ] Add filtering, sorting and full-row inspection to the database viewer.
  Keep edits separate and require confirmation for writes.
- [ ] Connect callback diagnostics to source locations and fixture replay.
  Show state changes and failed validation without exposing credentials.

## Genesis

- [x] Support [ACP agents](MCP.md#genesis), app generation, permission
  prompts, offline `preview_changes`, screenshots and revision-checked undo.
- [ ] Guide users through agent discovery, connection and a first request.
  Explain missing commands and permission failures.
- [ ] Let users review source, layout, migration and access changes before
  applying them. Reject stale approvals. Keep external writes separately
  confirmed and show which changes undo cannot reverse.
- [ ] Let an agent verify its result at narrow and wide sizes with fixtures,
  show the user what changed and stop on a failed check or cancellation.

## Production readiness

- [ ] Resolve the [unaudited native TLS backend](docs/development.md)
  before recommending production HTTP integrations.
- [ ] Review sandbox boundaries, integration grants, revocation during a
  request and host isolation with an independent security reviewer.
- [ ] Sign distributed builds and notarize the macOS bundle. Verify the
  downloaded app on a machine without developer credentials.
- [ ] Extend the [short load test](engineering/service-load.md) to a sustained
  run with worker memory, restarts, outages and missed background jobs.
- [ ] Validate the [Kool.dev prototype](engineering/kool-embedding.md) in
  a real host with tenant isolation, revocation and recovery checks.
- [ ] Promote Windows from experimental after packaging, upgrade, recovery,
  keyboard and visual checks on supported systems.

## Ecosystem

- [ ] Publish a curated app gallery with searchable community templates,
  reusable components, authorship and license information.
- [ ] Install an app from a pinned GitHub revision with a preview, explicit
  grants and an upgrade path that preserves user data.
- [ ] Catalog MCP and REST integrations with fixture-backed examples,
  required permissions and credential setup.
- [ ] Publish the [private engine adapter](engine/README.md) after validating
  the host API and documenting compatibility and support commitments.
