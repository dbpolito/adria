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

for arg in "$@"; do
    if [ "$arg" = --tools ] || { [ "$arg" = --showcase ] && command -v go >/dev/null; }; then
        make adria-tools >&2
        break
    fi
done

exec ./adria "$@"
