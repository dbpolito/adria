#!/bin/sh
set -eu

exec sh "$(dirname "$0")/../adria-glass/build.sh" gallery
