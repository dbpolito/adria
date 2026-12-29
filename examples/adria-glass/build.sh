#!/bin/sh
set -eu
cd "$(dirname "$0")"
case ${1:-lab} in
  lab) src=lab; name=adria-glass ;;
  gallery) src=../liquid-glass; name=lens ;;
  *) exit 2 ;;
esac
out="$PWD/../../.adria-build"
mkdir -p "$out"
tmp=$(mktemp -d "${TMPDIR:-/tmp}/adria-glass.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R ../../glass workspace.blood package.lock "$tmp/"
mkdir "$tmp/lab"
cp "$src"/*.blood "$tmp/lab/"
cd "$tmp"
blood test lab
blood check
blood lint
blood build lab -o "$out/$name"
