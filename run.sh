#!/bin/sh
set -eu

CDPATH='' cd "$(dirname "$0")"

if [ "$(uname -s)" = Linux ]; then
    mkdir -p .linux
    export TMPDIR="$PWD/.linux"
fi

# Keep build output out of JSON emitted by --compile-page and --compile-demo.
if [ "${1:-}" = --rebuild ]; then
    shift
    make rebuild >&2
else
    make all >&2
fi

if command -v go >/dev/null; then
    make adria-tools >&2
fi

exec ./adria "$@"
