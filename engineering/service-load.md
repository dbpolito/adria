# Concurrent workspace fixture

Run `node scripts/service-load.mjs` from the repository root on Linux with
an existing `./adria`, Node, `/proc` and `getconf`. The script prints JSON.
It creates a temporary home and workspace, serves a fixed REST response on
IPv4 loopback and pairs four API clients with one loopback server. Both
listeners use ephemeral ports. Initialization has a 5 s timeout, the server
has a 45 s lifetime limit and each API request has a 3 s timeout. The script
stops the server and removes the temporary directory on exit through `finally`.

## Measured 2026-12-30

Node v26.13.0, Linux 7.2.15-1-omarchy, AMD EPYC 9645 96-Core Processor.
Existing executable SHA-256:
`1ef17d09a5c27db6204da66a41841a0c8d126c679b7f6bd823e36f5cb8779ffc`.

In **23.591 s**, all 84 rounds passed. Each round reads four snapshots
concurrently, checks their revisions and counter values, then races four
increments against that revision. Exactly one committed each time. The other
three returned HTTP 409 and were never retried. The final read confirmed
84 increments and 84 revision advances. Each round includes a 250 ms pause.

| Request | Count | Median ms | p95 ms | Max ms |
| --- | ---: | ---: | ---: | ---: |
| Workspace snapshot | 336 | 5.01 | 9.42 | 13.85 |
| Committed action | 84 | 21.12 | 29.33 | 37.16 |
| Stale action | 252 | 4.32 | 9.06 | 14.78 |

Times include client fetch through JSON parsing, using nearest-rank percentiles.
Setup and the final verification read are excluded from the table.

**Background reads:** the monitor rendered the fixture row on mount. After
setup the fixture received two GETs at 9.974 s and 20.166 s, 10.192 s apart
for a 10 s schedule. The jobs endpoint still listed the monitor as enabled
with an empty status. The script requires at least two requests and checks
each arrival within 2 s of its nominal offset. The schedule starts during
mount, slightly before measurement. These arrivals demonstrate dispatch;
the fixture returns HTTP 200 but does not verify each result was consumed.
Two intervals give little evidence about long-term drift, outages, retry
behavior or restart recovery.

**Server process:** `/proc` user plus system CPU time increased by 350 ms
(about 1.5% of one core over the paced run). RSS went from 26.93 to 27.79 MiB;
the process lifetime high-water mark was 27.79 MiB. These figures exclude
worker processes, Node clients and the fixture. The short run cannot establish
memory stability or total deployment requirements. The tiny workspace,
loopback network and synchronized bursts also limit comparisons with browser
traffic, larger datasets or sustained load.

Repeating with `a989848` took 23.959 seconds. All 84 commits and 252
conflicts matched expectations, the p95 commit time was 37.91 ms and the
two reads arrived at 9.980 and 20.047 seconds. Server CPU was 340 ms and
peak server RSS was 29.86 MiB.
