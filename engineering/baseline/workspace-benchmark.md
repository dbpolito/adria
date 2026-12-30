# Native workspace benchmark

From the project root on Linux or macOS, with the usual test dependencies:

```sh
results=$(mktemp -d)
ADRIA_BENCHMARK_DIR="$results" make test
cat "$results/workspace.csv"
```

Use a fresh directory each run. The test removes its temporary workspaces
and leaves the CSV in the supplied directory. Without `ADRIA_BENCHMARK_DIR`
it skips the workload. There are no timing thresholds.

Each workspace starts with 2 or 32 separately mounted counter pages. Each
page has one numeric binding initialized to zero, a text label and an Add
button. After initial publication and one unreported increment and save,
the test records ten more increments of the first page. Each row reports
the pre-action snapshot size in bytes and elapsed nanoseconds:

- `clone_ns`: `Board.clone()` alone, excluding destruction.
- `serialize_ns`: `board_json` on the original board.
- `action_ns`: native `Msg.Act` dispatch through PsychoScript worker startup,
  callback execution and installation of the updated board. Excludes painting.
- `save_ns`: `save_workspace` including its own serialization, SQLite commit
  and revision notification. Only the first page's count changes.

Compare medians per size on the same machine, filesystem and Blood version.
The intervals measure separate calls; action and save can serialize internally.

## Baseline

Linux x86-64, Blood 0.0.26, local temporary filesystem, ten samples per size.
The table reports medians in milliseconds, rounded to three decimal places.

| Pages | Snapshot bytes | Clone | Serialize | Action | Save |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 923 | 0.011 | 0.013 | 24.518 | 2.242 |
| 32 | 14,008 | 0.090 | 0.210 | 29.264 | 8.390 |

For this workload a clone and a serialization together cost under 1% of
one action plus save at either size. Retain full snapshots as the reference.
The extra 6 ms of save time at 32 pages deserves separate profiling before
attributing it to serialization. These measurements do not bound the cost
of a near-limit snapshot, repeated idle checks or a long-lived worker.

## Save boundaries

`needs_commit` compares the serialized board with the last saved snapshot
and also checks for pending SQLite work. Autosave supplies its current board;
the server compares a private job against the service's saved version.
Checkpoint, restore and Genesis use `unsaved_workspace` on the live board.
An unpublished draft alone does not count as a saved-data change. The
workspace refresh guard separately blocks drafts and pending writes before
checking the revision file.

Connected clients have no local SQLite queue. They compare the board alone,
send changed bindings or layout and also dispatch actions with no edits.
Using the local save predicate there would change which requests are sent.
No incremental tracker was introduced, so full snapshots remain the only
persistence implementation.
