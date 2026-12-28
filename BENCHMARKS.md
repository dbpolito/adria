# Agent benchmarks

Run with Node 24 and a built `adria` executable. Each task uses a fresh
workspace, a synthetic prompt and a real ACP session. **This uses model
quota.** Run from a trusted checkout with an authenticated agent.

```sh
ADRIA_MODEL=openai/gpt-6.3-astra node scripts/benchmark-agents.mjs edit repair crm finance issues
```

Pass just the case names you need. `ADRIA_ACP='["opencode","acp"]'` is
the default. Another adapter must advertise a model selector in ACP config
options. Set `ADRIA_MODEL` to its exact model ID. Review the harness's
own permissions first: the local Adria-only tool policy applies to OpenCode.
Adria declines ACP client permission requests. The issues case uses a
loopback service with a Linear-shaped response and no account access.
Temporary workspaces are removed. Set `ADRIA_BENCH_OUT` to an existing
directory to keep compiled snapshots for local visual review.

## Baseline, 2026-12-28

OpenCode V2, `openai/gpt-6.3-astra`, Linux, one run per task on `994ba83`.
Each saved workspace was reopened and compiled. These are smoke tests;
the assertions cover the listed properties. They don't measure design
quality, exercise all callbacks or estimate a pass rate across repeated runs.

| Case | Checks passed | Seconds | Tool calls | Failed calls | Total tokens incl. cached |
| --- | --- | ---: | ---: | ---: | ---: |
| edit | Count 37, Add and Reset retained on Counter | 21.8 | 8 | 0 | 33,202 |
| repair | Fixed invalid modifier; count, Items and Add present | 20.9 | 8 | 1 | 33,342 |
| crm | Contacts reference companies, Northwind visible, interactive control | 44.0 | 10 | 0 | 52,325 |
| finance | Expenses table, three or more rows, chart and interaction | 73.3 | 17 | 0 | 85,783 |
| issues | Response title, search input, table and refresh | 33.4 | 11 | 0 | 47,573 |

The adapter reports failed tool events, including intentional diagnostics
against a broken app. A failed call does not necessarily mean a retry.

## Replay checks

Reimporting the five compiled snapshots into separate workspaces allowed
additional testing without another model request. `inspect_layout` reported
no warnings at 420 px. The 640 × 780 Linux software previews showed the
CRM form and the budget chart with their labels. With `simulate_action`,
Reset returned 37 to zero, Add increased 37 to 38, a new contact appeared
in the table, and a $12.25 expense appeared with a receipt. In a separate
connected worker, Refresh fetched and displayed a changed issue title
from the loopback fixture.
