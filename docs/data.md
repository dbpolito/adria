# Data sources


```sh
./adria --dump-demo > playground.json
./adria --dump-kit > kit.json
./adria --validate examples/operations.json
./adria --scene examples/operations.json
```

For live updates, start with a full scene:

```sh
cp examples/operations.json live.json
./adria --watch live.json
```

From another terminal in the same directory:

```sh
cp examples/traffic.patch.json live.next
mv live.next live.json
```

Traffic changes from 1,204 to 1,849 req/s and load from 61% to 87%. The
capacity planner keeps its local inputs. A producer can atomically replace
the file with a scene or patch. Adria checks for changed contents about once
a second, pausing during editing, generation, transitions and kit browsing.
Only the latest contents are observed. Use snapshots for rapid feeds. Restore
a full scene before restarting. `--validate` also expects a full scene.
Invalid updates leave the last working view in place. Adria never writes back.


## HTTP data producer


Start the `--watch live.json` example in the README. In a second terminal,
point this separate producer at an endpoint you control:

```sh
node scripts/data-feed.mjs "$RECORDS_URL" incidents live.json 30
```

The optional final argument is the polling interval in seconds (minimum 5).
Omit it for one request. The producer performs GET requests without redirects
and expects 1–100 flat JSON objects with up to eight columns. It writes a table
patch via atomic rename. The target needs `query` (string), `sort`, `page` and
`chosen` (numbers). Use a disposable output file: the producer replaces it.
Endpoint selection is outside the generated scene. No API credentials are
provided to the interpreter.
