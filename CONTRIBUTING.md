# Contributing to Adria

For a bug, include the smallest example that reproduces it. For a feature,
describe the workflow in an issue before starting a large change. Report
[security problems privately](SECURITY.md).

## Try a change

Follow the [build guide](GUIDE.md#run) for your platform. On Linux or macOS,
from a trusted checkout:

```sh
npm ci
make
./run.sh --showcase
```

The showcase is temporary. Use a disposable `--workspace DIR` to test
persistence. Keep personal workspaces, credentials and integration data out
of the repository. Use fixtures for network services.

## Check your work

Run Blood builds sequentially in a checkout. On Linux or macOS run `make test`;
on Windows follow the [Windows guide](GUIDE.md#windows) and run `npm run test:windows`.

- For UI changes, use shared Kit controls. Check the desktop and browser at
  narrow and wide sizes. Run `make web`, `npm run demo:build` and
  `npm run test:visual` with Playwright Chromium installed.
- For SDK changes, update discovery, examples and callback tests. Run
  `npm run docs:refresh` after `make` and include tracked generated files.
- For storage changes, append migrations and verify existing workspaces,
  opaque record IDs and custom fields survive a save and reopen.

See the [development guide](docs/development.md) for toolchain details.
Keep PRs focused and describe the user-visible change, tests run and any
platforms you could not check. Include screenshots for visual changes.
