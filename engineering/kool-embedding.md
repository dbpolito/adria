# Kool cost dashboard prototype

Run `make web`, rebuild Adria with `make`, then run
`ADRIA_CHROMIUM=/path/to/chromium node --test scripts/kool-*.test.mjs`.
These tests start temporary services on loopback. They require no Kool account.

`scripts/kool-fixture.mjs` runs a separate Adria service per team. A
deterministic ACP provider receives one prompt through Genesis and authors
the dashboard via MCP. Its source is fixed. The separate read-only MCP
server exposes `project_costs` for the fixture's project. Reopening the same
workspace reads the revised amount without sending another prompt.

## Host responsibilities

1. Authenticate the user, authorize the requested team and app, then supply
   the corresponding service client. `scripts/kool-host.mjs` models one
   session with two team memberships. It stores the workspace bearer token
   on the server and issues a fresh frame URL for each switch. Every request
   checks the session cookie, current URL and active membership. POSTs also
   require the host origin. The fixture limits actions to the filter,
   refresh and mount. It blocks workspace administration and arbitrary APIs.
   The service's `project_costs` MCP handler routes reads through the active
   Engine `runAction` scope. Revoking cost access stops subsequent reads
   while the app remains open. See `scripts/kool-host.test.mjs`.
2. Serve the Canvas assets alongside a document with `data-adria-embed="app"` on
   its root. The connected client uses relative `api/v1/workspace`,
   `api/v1/actions` and `api/v1/events` URLs. The `;` surface prefix requires
   exactly one widget. The client reuses the normal changed-binding,
   confirmation, revision and reconnect paths. The renderer has no authority
   to select a tenant.
3. Own navigation and frame lifetime. The fixture removes the old iframe
   before switching. Its server closes the event stream on revocation and
   denies subsequent requests. The client clears its view on an authorization
   failure. Recreate the frame even when both apps use the same ID.

The fixture uses a dedicated service per team **and** per dashboard. Its
workspace and event stream are safe to forward only under that assumption.
The test session is in memory and the host has no production identity
provider. No deployment or cross-origin cookie support is implied.

## Independent views

Use the markup in `web/demo/index.html` with `connected.js`. Serve the same
asset list and Kit stylesheet as `web/embed.mjs`. Set `data-adria-embed` on
the frame's `html` element from trusted host configuration:

- `app` opens one app directly. `collection` opens the authorized workspace
  without server administration. For collections, also scope the layout
  endpoint and every app in the response to the session.
- `genesis` opens the existing Kit conversation panel. Supply `workspace`
  with just the revision, an authorized events stream and scoped `session`
  routes. The host must enforce authoring permissions on the server. Use
  `data-adria-brand` for the assistant title. The browser test stubs these
  chat endpoints; `scripts/genesis-verification.test.mjs` exercises ACP.

Set `data-adria-theme="light"` for an initially light surface. Host CSS
properties such as `--adria-radius` and `--adria-panel` override matching
Kit DOM tokens. The host owns its outer navigation, frame title and logo.
Same-origin parents receive `{adria:1,type:"navigate",id}`, `{adria:1,
type:"back"}` and `{adria:1,type:"notification",message}` via `postMessage`.
Check both `event.origin` and `event.source` against the current frame.
Treat messages as display data and never use them as authorization.

## Packaging decision

The existing Canvas client supplies keyboard input, layout, accessibility
and rendering inside an iframe. A host needs static assets, the scoped HTTP
routes, a session boundary and a way to retire views. Direct Blood integration
can use `scene` and `kitmodel` without a browser, but a native host must
supply drawing, focus, platform input and worker supervision. The prototype
needs no additional C ABI or language bindings.
