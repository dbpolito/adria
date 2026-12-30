# Completed roadmap: Adria Engine and embedding

See the [current roadmap](ROADMAP.md) for the public preview and subsequent work.

Adria is a local-first, embeddable platform for generative apps. The first
embedding milestone is a Kool.dev proof of concept using Adria's existing
Canvas/WASM client. A new renderer is outside the scope of that milestone.

## P0 — Foundations

**Goal:** Make it possible to change how Adria runs, saves or renders an app
independently. A key milestone is evaluating an existing app, resolving its
bindings and testing its actions without loading Blood UI or opening a window.
Preserve desktop and WebAssembly behavior, public APIs and saved workspaces
throughout.

Work through P0 and P1 in small changes that build and pass the checks below.
Keep each extraction separate from feature work.

### 1. Capture current behavior

- [x] [Trace one page](engineering/baseline/page-lifecycle.md) from PsychoScript through `scene/board.blood`, `kit/model.blood`
      and Kit rendering, then trace an input edit and a callback back to state.
      Record where desktop, connected and standalone WASM execution differ.
- [x] Use existing tests and [synthetic fixtures](scripts/behavior-fixtures.mjs) to capture the component tree,
      changed bindings and resulting state for a counter, a form and a table.
      Cover invalid input, cancelled confirmation and a stale server revision.
- [x] [Record baseline screenshots and interaction results](engineering/baseline/baseline-visual/README.md) at narrow and wide
      sizes for the workspace and an example app on desktop and WASM. Use
      `./run.sh --showcase` or a temporary workspace.
- [x] Reuse the fixtures across desktop, server, WASM and [headless tests](scripts/author-baseline.test.mjs) as
      each path becomes available. Cover navigation, permission denial,
      transaction rollback and snapshot round trips where supported.
- [x] [Measure board cloning, serialization, action latency and save time](engineering/baseline/workspace-benchmark.md) on
      small and large synthetic workspaces. Record inputs and repeatable commands.
- [x] [Restore a backup](scripts/recovery-baseline.test.mjs) into a temporary workspace and verify records after an
      interrupted save. Keep older SDK examples and sandbox denial cases in CI.

### 2. Consolidate component metadata

- [x] [Trace one component](engineering/baseline/component-metadata.md) from `scripts/catalog.mjs` through the SDK, parser,
      modifiers, editor completions, documentation, gallery and MCP discovery.
      Identify properties or defaults maintained in more than one place.
- [x] Use the existing [catalog](scripts/field-catalog.js) to define shared properties, defaults, bindings,
      event payloads and examples once. Generate consumers where practical and
      add consistency tests for handwritten validation and rendering.
- [x] [Verify that an example returned by MCP discovery](scripts/author.test.mjs) validates and its
      supported callbacks run through `simulate_action`. Extend coverage by
      component family.

### 3. Standardize diagnostics

- [x] [Give internal execution errors](app/diagnostics.blood) a code, category and message. Attach the app ID,
      component path, source location and recovery guidance when known.
- [x] [Trace an invalid binding and a failed callback](engineering/baseline/diagnostic-paths.md) through validation,
      execution and Genesis. Preserve existing public error formats and test
      that credentials and private integration data stay out of diagnostics.

### 4. Split application state by responsibility

- [x] [Map which parts of `State`](engineering/baseline/state-ownership.md) in `app/main.blood` each subsystem reads,
      changes and persists. Identify fields shared across subsystem boundaries.
- [x] Extract cohesive groups for workspace data, persistence, execution,
      integrations, jobs, Genesis, navigation, editing and window state.
      Migrate one group at a time and narrow function inputs as callers move.
      See the [current field groups](engineering/baseline/state-ownership.md).
- [x] [Verify that opening an overlay, cancelling a draft and switching pages](app/navigation_baseline_tests.blood)
      preserve the same selection, history and saved data as before.

## P1 — Adria Engine

### 5. Give each execution an explicit context

- [x] [Compare the temporary `State` values](engineering/baseline/execution-hosts.md) in `app/service.blood`,
      `app/tools.blood` and `app/author.blood`. Document the inputs and allowed
      effects for interactive, server, background, preview, validation and
      simulation runs.
- [x] Pass only the required app data, bindings, [execution limits](app/scripts.blood) and permitted
      host operations. Return an [explicit result](app/execution.blood) describing the updated tree,
      binding changes, pending writes, notifications and diagnostics.
- [x] [Verify that validation, simulation and previews](scripts/author-baseline.test.mjs) leave the live workspace
      untouched. Check that a background refresh finishing after navigation
      cannot replace the user's focus, drafts or pending database edits.

### 6. Share the action lifecycle

- [x] [Trace desktop and server actions](engineering/baseline/execution-hosts.md#from-input-to-dispatch) from input validation through permission
      checks, confirmation, execution, result validation, local commit and
      revision publication. Document where simulation must stop.
- [x] [Share the common steps](engineering/baseline/execution-hosts.md#from-input-to-dispatch). Keep binding resolution, validation and
      deterministic action handling independent of drawing.
- [x] Test cancellation, [failed commits, stale revisions](app/commit_baseline_tests.blood) and [lost responses](scripts/service.test.mjs).
      Publish revisions only after a successful local commit. Never replay an
      external write automatically when its outcome is unknown.

### 7. Separate the engine from rendering

#### Extract the portable Kit model

- [x] [Identify which fields](engineering/baseline/portable-kit.md) in `Node`, `Widget`, `Binding`, `Action` and their
      dependent types describe application data, and which hold drawing or
      interaction state.
- [x] Extract the portable types into a [Blood package](kitmodel) that builds without
      Blood UI. Keep existing `kit.*` constructors and public types usable
      by callers, including the [standalone counter](examples/counter/main.blood).
- [x] Separate [scene decoding and validation](scene/board.blood) from renderer initialization.
      Test existing snapshots, defaults, opaque IDs and custom fields against
      the baseline. Preserve the saved scene format.
- [x] Add a [build check](scripts/check-kitmodel.mjs) that exercises the portable model on native and WASM
      targets without pulling in Blood UI.

#### Separate application behavior from UI events

- [x] Translate Kit events into [action inputs](kitmodel/state.blood). Keep focus, selection, scrolling,
      pointer tracking, layout measurement and animation in the renderer.
- [x] Keep PsychoScript evaluation sandboxed. Preserve host ownership of SQLite
      transactions, credentials, integration grants and external write confirmation.
- [x] Exercise [an edit and a callback without a window](scripts/author-baseline.test.mjs). Compare the resulting
      tree, changed bindings and persisted state with the phase 1 fixtures.
      Verify that rendering alone never triggers a write or callback.

#### Connect the existing clients

- [x] Use the shared model and behavior in desktop and WASM Kit rendering.
      Keep drawing, control styling and platform fallbacks in Kit.
- [x] Verify that [connected clients](scripts/service.test.mjs) still send only changed bindings and
      preserve revision checks, cancellation and recovery after a lost response.
- [x] Remove superseded implementations once the corresponding regression
      checks pass. Document package dependencies and where to add a component,
      an action or a [platform-specific interaction](docs/development.md#portable-packages).

### 8. Define host capabilities and isolate browser build changes

- [x] [Document which hosts](engineering/baseline/execution-hosts.md#host-capabilities) provide database access, integrations, scheduling,
      notifications, attachments, clipboard and navigation. Route requests
      through explicit host operations with permission and confirmation checks.
- [x] [Test denied and unavailable operations](scripts/host-capabilities.test.mjs) with fixtures. Verify that
      credentials and integration execution remain on the host.
- [x] [Isolate the upstream `ui.web` source edits](web/ui-web.mjs) in `web/build.mjs`. Retain
      version checks, test the affected browser behavior and replace individual
      edits with supported upstream hooks as they become available.

### 9. Centralize persistence and measure change tracking

- [x] [Compare save, history, Genesis and connected-client checks](engineering/baseline/workspace-benchmark.md#save-boundaries) for unsaved
      work. Share equivalent checks while preserving how each treats drafts
      and pending SQLite writes.
- [x] Use the [phase 1 measurements](engineering/baseline/workspace-benchmark.md#baseline) to decide whether tracking changed apps,
      bindings and layout would materially reduce cloning or serialization.
- [x] If justified, compare incremental results against full snapshots through
      edits, undo, imports, failed saves and reconnects. Require identical
      persisted data and revision behavior before removing any fallback.
      Not applicable to the measured workload: full snapshots are retained.

### 10. Clarify session and interaction state

- [x] [Document the lifetime and owner](engineering/baseline/state-ownership.md) of persistent data, client session state,
      drafts, renderer interactions and derived values. Preserve existing
      app-defined bindings and sharing behavior.
- [x] [Exercise two connected clients](scripts/service.test.mjs) against one temporary workspace. Verify
      shared revisions and independent focus, scrolling and unsubmitted drafts.
      Record any proposed changes to sharing semantics for separate review.

## P2 — Generative apps

After P1, application verification and the P3 embedding prototype can proceed
in parallel.

- [x] Run [reusable app scenarios](scripts/author.test.mjs) against isolated data and integration fixtures.
      Assert rendered values, callback results and database changes.
- [x] Let [Genesis run those scenarios](scripts/genesis-verification.test.mjs), diagnose failures and verify corrections
      before presenting a change. Report what was tested and what remains unverified.
- [x] Preview source, permission and schema changes. [Test upgrades and recovery](scripts/upgrade-rehearsal.test.mjs)
      against a copy of existing data before introducing app-level version history.

## P3 — Adria Embedded: Kool.dev proof of concept

**Goal:** Let a product such as Kool.dev offer app creation and execution inside
its own interface. A team member could ask Genesis for a project cost dashboard
using Kool's AI model, then reopen it later to fetch current costs through Kool's
MCP tools without another model call.

### First milestone: one app in Kool.dev

- [x] Embed the existing Canvas/WASM client in a [test host](scripts/kool-host.mjs). Open a single app
      directly inside the host's navigation without showing the desktop workspace.
      Reuse the HTTP API and TypeScript client where possible.
- [x] Use a [fixture for Kool's AI provider](scripts/kool-fixture.test.mjs) and a read-only Kool MCP fixture to
      generate a project cost dashboard. Save it, change the fixture data and
      reopen it. Verify that costs refresh without another model call.
- [x] [Test resizing, keyboard focus and reconnects](scripts/kool-host.test.mjs) inside the host. Switch teams
      and verify that the prior view clears and unauthorized projects remain
      inaccessible, including through direct API requests.
- [x] [Document which host hooks](engineering/kool-embedding.md) the prototype actually needed. Use those
      findings to scope the reusable integration API and SDK.

### Reusable host integration

- [x] Build on phases 5, 7 and 8 to expose a [headless Adria Engine package](engine/README.md).
      Define how a host creates, validates, saves, loads and runs an app
      independently of the desktop workspace.
- [x] Define a [versioned host API](engine/index.mjs) for identity, authorization, storage, AI
      providers and MCP integrations. Keep standalone defaults available.
- [x] Let hosts configure which tools Genesis can discover and which tools
      each app can invoke. [Recheck host permissions and app grants](scripts/native-engine.test.mjs) on every
      call. Keep credentials on the host and require explicit confirmation
      for external writes.

### Tenant isolation and ownership

- [x] Derive the user and team from the authenticated host session. Define who
      can create, run, edit and share each app, including after access changes.
- [x] [Isolate app data, Genesis conversations, credentials, caches, jobs](scripts/engine-host.test.mjs) and
      event streams by tenant. Test two teams with overlapping resource IDs,
      revoked access and a background job queued before revocation.
- [x] Set per-tenant execution limits and track usage and audit events without
      logging private payloads or credentials.

### Embedded experience and delivery

- [x] Let hosts embed a [single app, Genesis or an app collection](engineering/kool-embedding.md#independent-views) independently.
      Support host branding, theme tokens, navigation and notifications.
- [x] [Compare packaging the Canvas client](engineering/kool-embedding.md#packaging-decision) for embedding with direct Blood
      library integration. Evaluate a stable C ABI and language bindings only
      if a host needs them.

## P4 — Production and distribution

- [x] [Rehearse backup restoration, interrupted saves, upgrades and rollback](engineering/release-rehearsal.md#compatibility-evidence)
      on disposable workspaces. Verify data integrity across supported releases.
- [x] [Measure concurrent use, background job reliability and resource consumption](engineering/service-load.md)
      before moving beyond the isolated embedding prototype.
- [x] [Automate release builds and smoke tests](.github/workflows/rehearsal.yml) for desktop and self-hosted
      deployments. Document health checks and recovery procedures.

## Checks for each implementation change

- [x] Run Blood builds and tests sequentially: `make`, `make test`, `make web`
      and `npm run demo:build`. Build and run the standalone Kit counter.
- [x] Compare desktop and WASM against the baseline at both sizes. Check
      typing, focus, scrolling, dialogs, keyboard navigation and drag interactions.
      Investigate visual differences before updating any reference images.
- [x] Open and save a disposable copy of an existing workspace. Verify that
      apps, snapshots, record IDs and custom fields survive the round trip.
- [x] Confirm compatibility with the JavaScript SDK, Kit callers, Genesis,
      MCP and the server API. Run `git diff --check` and review `git status`.

## Deferred: semantic HTML

Revisit Blood Web, server-rendered HTML updates and WASM hydration only if
the Canvas prototype reveals a concrete host requirement for a DOM renderer.
