# Adria Engine host API v1

`createEngine` is a server-side adapter for products embedding Adria.
The optional Node 24+ adapter uses the existing native executable over MCP
and loopback HTTP. The desktop executable still runs independently. The
package is private to this checkout and uses the generated `api/client.ts`.

```js
import {createEngine} from './engine/index.mjs'
import {nativeWorkspace} from './engine/native.mjs'

// Provision one fresh, host-selected absolute root per (team, app).
const store=nativeWorkspace({binary,root})
await store.initialize()
const engine=createEngine({
  version:1, identify, authorize, limits, audit,
  storage:async(team,id)=>lookupProvisionedStore(team,id)
})
const page=await engine.open(session,'counter')
const {revision}=await page.request('create',{revision:1,source})
const snapshot=await page.request('run',{revision,action:'onClick:add'})
```

Provisioning and the low-level `nativeWorkspace.call` interface are trusted
administrative operations. Never expose them directly to a browser. Pass
plain JSON to `request`. Create and validate new apps with a matching named
default export. For an existing app pass its `id` to `validate`. `load`,
`preview`, `save`, `render`, `simulate` and `verify` use the arguments and
results of `get_app`, `preview_changes`, `update_app`, `render_app`,
`simulate_action` and `test_workflow` in [MCP.md](../MCP.md). `workspace`
and `run` use [the HTTP snapshot and action contracts](../SERVER.md).
Pass the current revision on writes. A timeout or lost reply can mean the
write already committed. Read the workspace and reconcile before continuing.

## Host contract

Hooks can be asynchronous. All identity and access decisions belong on the
host. A handle is bound to its original user, team and app. Switching teams
requires a new handle.

- `identify(session)` resolves `{user,team}` from an authenticated session.
  `authorize(identity,app,operation)` must return `true` for that exact
  operation. Recheck current membership and ownership on every call. In
  the example policy owners create, edit, run and share. Readers get only
  `workspace`, `render` and `run`. `share(identity,app,args)` changes the
  host ACL. An existing handle loses access on the next check. An in-flight
  external write may have completed before access changed.
- `storage(team,app)` returns a dedicated `{call,workspace,runAction}` adapter.
  Keep paths, service tokens and streams private. Never point a single-app
  handle at a multi-app workspace. The native adapter uses a temporary home
  and a 15-second process timeout. Authoring and snapshot calls use an
  empty tool configuration. For `run`, the adapter starts an authenticated
  loopback MCP bridge scoped to this execution. The worker gets a catalog
  of names and modes. Each `tools/call` resolves its handler on the host.
- **Custom stores:** replace `action(body)` with `runAction(body,access)`.
  Raw service clients are rejected because their integration calls bypass
  host authorization. `await access.catalog()` returns the initial app
  catalog. Route every actual invocation to `await access.call(name,params,mode)`
  using the advertised `read` or `write` mode. Never send the access object
  to app code. It expires when `runAction` settles. Bind it to a single
  execution; do not share a dispatcher across users or background jobs.
  The [Kool fixture](../scripts/kool-fixture.mjs) serializes actions for a
  dedicated single-user service with no background jobs. Independent jobs
  need their own authorization context.
- `tools(identity,app,audience)` returns fresh descriptors with `name`,
  `mode` (`read` or `write`), `allowed` (host policy), `granted` (app
  grant), `version` and `call(params)`. The host must bind credentials,
  validate arguments and enforce resource access at dispatch. `discover`
  returns names and modes available to Genesis. `generate` calls
  `generate(identity,app,args,{catalog,read})` with up to 16 authorized
  reads. Scope provider conversations, caches and credentials to the team.
  This hook supplies a host-selected provider; it does not install a global
  ACP agent or inject provider access into PsychoScript.
- `invoke` accepts `{tool,params}`. Before a write, the engine requires
  `confirm(identity,app,name,params)` to return `true`, then rechecks access
  and the grant version. Change the version on any destination, permission
  or account change. A confirmed `run` asks the host to approve `action`
  with its revision, callback and state. Every callback integration call
  checks `run`, `invoke`, `discover` and the current tool permissions.
  Writes also require host approval of the actual arguments and a fresh
  grant check after approval. Show the user the exact proposed operation.
  The app cannot supply the confirmation hook. `queueRead` returns
  a task that checks current access at execution and rejects writes.
- `limits(team)` supplies `concurrency` and `perMinute` (defaults 2 and
  120). Limits are per engine process. `audit` receives the identity, app,
  operation, background flag, outcome and elapsed milliseconds, without
  arguments, result bodies or credentials. Supply shared admission control,
  durable audit storage and transport deadlines in a multi-process host.
  This adapter does not provide distributed scheduling or credential storage.

Identical `get_app` requests queued on the same native store before its
dispatch microtask share one process. Each `load` still goes through host
authorization, limits and auditing and receives an independent result.
Later reads start fresh. Actions and writes always run separately.

See `scripts/engine-host.test.mjs` for a complete fixture and
`scripts/native-engine.test.mjs` for executable authoring and persistence.
Run `node scripts/benchmark-engine.mjs [path-to-adria] [rounds]` to measure
latency and native process launches in a temporary workspace.
