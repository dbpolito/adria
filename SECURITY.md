# Reporting a vulnerability

[Report a vulnerability privately on GitHub](https://github.com/dbpolito/adria/security/advisories/new).
Use this channel for sandbox escapes, unauthorized integration calls, data
exposure and other security issues. Keep details out of public issues and PRs
until a fix or mitigation is available.

Include the commit or version, platform, affected feature, expected permission
boundary and a minimal reproduction with synthetic data. Remove tokens,
personal records, workspace paths and any other sensitive information.
Only test against disposable workspaces and services you control.

## Preview status

Adria is in development. Security fixes target `main`; there are no maintained
release branches yet. The [native HTTP client](docs/development.md) uses
Blood's unaudited TLS backend. Avoid production credentials and sensitive
workloads. Keep the workspace server on loopback unless you have reviewed
the [server configuration and access controls](SERVER.md).
