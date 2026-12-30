# Working on Adria

Adria is a native Blood workspace for editable JavaScript apps. Keep the desktop
runtime self-contained and independent of any particular ACP agent. Node.js is
for development and builds. See `README.md` for platform setup.

## Keep public behavior and discovery in sync

When adding, changing or removing a public API, update every affected surface
in the same change. A working `ui.*` function is incomplete if an agent cannot
find it, inspect its arguments and run its example.

- **Native components:** keep `kitmodel/primitives.blood`, `scene/board.blood`, Kit
  rendering and events, `scripts/catalog.mjs` and the gallery example aligned.
- **JavaScript helpers:** implement in `scripts/recipes.js` or `scripts/sdk.js`.
  Register the signature, behavior, bindings and runnable example in
  `scripts/helpers.mjs`. A mention in the layouts guide alone leaves
  `describe_component` unable to find the helper.
- **Modifiers and overloads:** update `scripts/modifiers.js` (including
  `helperModifiers`), `scripts/modifier-help.js` and, for argument-dependent
  completions, `web/code.mjs`. Document callback payloads, index conventions,
  cancellation, failure behavior and any required permissions.
- **CLI, MCP and Genesis:** check CLI usage and `README.md`, the embedded guide
  (`scripts/guide.mjs`), MCP schemas and handlers (`scripts/author.mjs`,
  `app/author.blood`), `MCP.md`, `app/server.blood` and the app-authoring skill
  (`.agents/skills/adria/SKILL.md`). Keep examples and instructions consistent.
  For new actions, check `simulate_action` and the tool worker's write policy.
- **Server contracts:** update `SERVER.md` and `scripts/server-api.mjs`, then
  run `node scripts/server-api.mjs` to regenerate OpenAPI and the TypeScript client.

Edit the sources of generated docs, including `APPLICATIONS.md` and
`scripts/recipes.md`. Check `scripts/docs.mjs` for which files it writes.
Add new embedded inputs to the `Makefile` dependency lists so `./run.sh`
rebuilds automatically. Keep shared metadata in one place and derive counts
from the catalogs.

## Design and safety

- Use Kit for every workspace and app control, including toolbars, widgets,
  dialogs, Genesis and Notifications. Before changing UI, locate the equivalent
  Kit component and trace its renderer. If a capability is missing, add a
  reusable option or variant there and migrate equivalent callers together.
- Keep control appearance and interaction states in Kit. Use the same button
  renderer for icon and text actions and the same card primitives for widgets
  and floating panels. Express blur, transparency and selection through Kit
  options. Never branch on a screen name or control key to style a component.
- Before finishing a UI change, check the diff for local copies of Kit styles
  and verify the shared behavior in the workspace and an app. See the Liquid
  Glass section in `docs/development.md` for materials and platform fallbacks.
  Compose common workflows in JavaScript.
- Preserve saved apps, snapshot formats, opaque record IDs and custom fields.
  Append SQLite migrations; never rewrite applied migrations.
- Keep PsychoScript sandboxed and rendering free of side effects. Credentials
  and integration execution stay on the host. Respect app grants and require
  explicit confirmation for external writes. Use fixtures for integration tests.
- Use a temporary workspace or `./run.sh --showcase` for experiments. Protect
  the user's real workspace, uncommitted edits and unrelated files.

## Verify before finishing

Run checks relevant to the change. Run Blood builds and tests **sequentially**
in one checkout; concurrent runs can supersede each other.

1. Build with `make` before generating examples. For SDK, guide or example
   changes, run `npm run docs:refresh` and include the tracked generated changes.
   Rebuild if generation changed embedded inputs.
2. For a builder, check `./adria guide ui.NAME --json`, MCP `search_components`,
   `describe_component` and `get_guide`. Validate the returned source with
   `validate_app`. Exercise callbacks with `simulate_action` where supported.
   `node --test scripts/author.test.mjs` checks runtime discovery and examples.
3. Run `make test` for native and JavaScript changes on Linux/macOS, or
   `npm run test:windows` on Windows. Use the project build wrapper for native
   compiler and linker settings.
4. For UI changes, verify desktop and WASM interaction at narrow and wide
   sizes. `make web` embeds the connected browser client; `npm run demo:build`
   checks the standalone demo. See `.github/workflows/test.yml` for browser
   integration and visual checks.
5. Review `git status` and `git diff --check`. Commit and push focused changes
   as requested. Report skipped checks and CI blockers. Publishing docs,
   deploying the demo and cutting releases require separate authorization.
