# Release rehearsal

## Compatibility evidence

On Linux x64, the rehearsal used a separately built pre-extraction
`c2671a9` binary to initialize an app, add a record and create a backup.
Candidate `a989848` restored it into a separate directory, added a table
and reader permission, checked private-table denial and rolled back via a
checkpoint. Both binaries read the recovered snapshot with the original
records. The original directory stayed byte-identical.

For each new preview, extract the previous release and the candidate into
separate directories and point the upgrade test at both executables:

```sh
ADRIA_PREVIOUS_BINARY=/absolute/path/to/previous/adria \
  ADRIA_CANDIDATE_BINARY=/absolute/path/to/candidate/adria \
  node --test scripts/upgrade-rehearsal.test.mjs scripts/recovery-baseline.test.mjs
```

Use only verified binaries. Each omitted path defaults to the checkout's
executable. The recovery test separately
exercises interrupted saves before and after the SQLite commit, opaque IDs
and nested custom data.

The Linux desktop and WASM [visual baseline](baseline/baseline-visual/README.md)
was repeated at 470 and 1080 pixels wide. Twelve of sixteen desktop captures
matched exactly. The four dialog and filter frames differed by at most
0.031% normalized mean absolute error. WASM differences reached 1.011%;
the Customers, draft and revenue views retained their layout. The existing
The original WASM captures show dialog button clipping. After the Kit
label fix in `6db697f`, fresh 470 and 1080 px captures showed the full
**Add company** label. The [browser tests](../web/visual/showcase.spec.mjs)
exercise typing, Escape and submission at both widths.

The [first archive rehearsal](https://github.com/dbpolito/adria/actions/runs/52824024157)
at `b44d72b` passed for Linux x86-64 and macOS arm64 with uploads disabled.
It verified the extracted packages can compile the showcase and load Gallery
from an empty working directory. Repeat on the exact release candidate.

Local checks do not cover Windows, macOS Metal, signing or distribution.
Before production use, review the native HTTP client's `tls.Unaudited`
backend with the upstream security guidance. The Linux build also warned
about Clang 23.1.3 loop vectorization; use the pinned CI compiler or an
upstream-fixed version for release builds.

Use a clean checkout of the candidate revision. Record the commit, OS,
architecture, tool versions and final smoke result. Require the existing
[native and web checks](../.github/workflows/test.yml) for that same revision.
The manual **Release rehearsal** workflow runs the commands below on Linux
x64 (desktop and web) and macOS arm64 (desktop bundle). It has read-only
repository access and skips uploads by default. It never creates a tag,
GitHub Release or deployment. Keep its Blood archive pins and host packages
aligned with `test.yml`.

## Optional v0.1.1 preview downloads

In **Actions → Release rehearsal → Run workflow**, select a trusted, reviewed
revision. Both jobs package and test the archives even when `upload_preview`
is unchecked. Check it
only when authorized to distribute public preview binaries. Anyone with read
access to the repository can download the Actions artifacts while signed in.
Each platform uploads independently after its own checks pass, so verify both
jobs succeeded. Artifacts expire after seven days. With uploads enabled,
the install jobs download the archives to fresh runners without installing
Blood, verify the checksums, and exercise the bundled examples, counter
action, persistence and recovery. Review the two installed Linux showcase
captures as well as the browser tests. The macOS job verifies the ad hoc
signature and version but cannot establish Gatekeeper acceptance.

Download `adria-v0.1.1-preview-linux-x86_64` or `adria-v0.1.1-preview-macos-arm64`
from the run summary. Unzip the Actions download into an empty directory.
Check the run's commit and compare the SHA-256 with the packaging log before
extracting. The checksum beside the archive detects corruption; it does not
authenticate the publisher.

```sh
# Linux x64
sha256sum -c adria-v0.1.1-preview-linux-x86_64.tar.gz.sha256
tar -xzf adria-v0.1.1-preview-linux-x86_64.tar.gz

# macOS arm64
shasum -a 256 -c adria-v0.1.1-preview-macos-arm64.tar.gz.sha256
tar -xzf adria-v0.1.1-preview-macos-arm64.tar.gz
```

Linux targets Ubuntu 24.04 x64. Keep `adria` beside `lib/` and `examples/`; the package
uses `patchelf` on a copy to resolve wgpu-native via `$ORIGIN/lib`. System
desktop libraries and graphics drivers are still required. The macOS desktop
preview contains an ad hoc signed `Adria.app` without notarization. Gatekeeper
may block it. A real Mac is still needed to check Finder launch and Metal.

`scripts/release-preview.sh` extracts the archive into a fresh directory,
checks library resolution or the bundle signature and repeats the smoke test
using `--binary` for the extracted executable. Archives include Adria's
`LICENSE` and notices in `licenses/` for Blood (`LICENSE.txt`), Lucide/Feather,
PsychoScript, @cfworker/json-schema and, on Linux, wgpu-native. Review notices
and transitive dependency licenses before distribution and when updating pins.

## Local run

Install the [desktop prerequisites](../GUIDE.md#run), Node 24 and Blood 0.0.30.
For the full build add Clang with WebAssembly support and `wasm-ld` as in
[SERVER.md](../SERVER.md). Run one Blood build or test at a time per checkout.

```sh
npm ci
node scripts/release-smoke.mjs --build
```

`--build` runs `make web` to embed the connected client and rebuild `./adria`.
For a desktop-only target use `--build --desktop`; for desktop and the
headless API without checking browser assets use `--build --api`. Both use
`make rebuild`. A previous web build can leave embedded assets in place.
On macOS all build modes also run `make mac-app` and exercise the executable
inside `.adria-build/Adria.app` for desktop checks. That bundle uses ad hoc
signing. On Linux keep the checkout's `.linux/lib` available: the linker
wrapper embeds its path. A successful local run does not verify relocation.
Windows builds remain in [Windows CI](../.github/workflows/windows.yml).

Omit `--build` to test the existing root executable without invoking Make:

```sh
node scripts/release-smoke.mjs
```

The script uses a temporary home and Counter workspace. It checks native
compilation, starts `serve` on an ephemeral loopback port, verifies the HTML,
connected script and WASM, checks unauthorized access and single-use pairing,
compares status and workspace revisions, then increments the counter. After
shutdown it reads the saved count and checks a backup restored to a fresh
directory. `--desktop` skips the server and checks the initial count instead.
Any failed check exits nonzero. A missing web bundle requires `make web`.
The session is disposable; keep pairing links and tokens out of logs.

These are headless checks. On a target display, open a disposable workspace
in the native window, change a value, close and reopen it. For browser
deployments pair a browser with a disposable server, change the value and
reload. Verify input, rendering and persistence at both narrow and wide sizes.

## Running service health

- From the host, check that the expected process owns the configured loopback
  port. For a web build, `curl -fsS http://127.0.0.1:4096/` should return HTML
  referencing `connected.js`. Adjust the port to match the service.
- An unauthenticated `GET /api/v1/workspace` should return 401. If it exposes
  data, isolate the listener immediately. From an already paired client,
  `GET /api/v1/status` should return 200 with a revision. Compare it with
  `GET /api/v1/workspace` while idle and check the expected widgets. A restart
  invalidates sessions; pair again privately. Avoid synthetic writes on live data.
- Check **Server → Jobs**, storage space and recent service errors. Treat
  logs as private because startup prints a pairing link. A successful HTTP
  response alone cannot verify scheduled reads or external integrations.

## Recovery

1. Before changing versions, close writers and stop the service. Keep the
   previous executable and matching libraries. With the previous version,
   create a private backup at a new path and verify a restore on a copy:

   ```sh
   ./adria --backup-workspace Team Team-before
   ./adria --restore-workspace Team-before Team-preview
   ./adria --compile-workspace Team-preview > /dev/null
   ```

2. If checks fail, stop the candidate and preserve its workspace separately
   for investigation and reconciliation. Switch back to the previous binary
   and libraries. Restore the pre-change backup to another unused path:

   ```sh
   ./adria --restore-workspace Team-before Team-recovered
   ./adria --compile-workspace Team-recovered > /dev/null
   ```

3. Verify app sources, records, migrations and attachments. Backups exclude
   connection profiles and nested history. Review host configuration separately.
   Reconcile later writes and external effects before resuming schedules;
   restoring SQLite cannot reverse remote actions. Avoid opening a migrated
   workspace with an older binary.
4. Point the desktop or service at `Team-recovered`. Start only one owner,
   pair clients again and repeat the health checks. Keep the original and
   backup private until recovery is confirmed.
