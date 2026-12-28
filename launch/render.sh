#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ $(uname -sm) != "Darwin arm64" ]] || (( $(sw_vers -productVersion | cut -d. -f1) < 15 )); then
  echo "This launcher requires macOS 15+ on Apple Silicon." >&2
  exit 1
fi
if ! xcode-select -p >/dev/null 2>&1; then
  echo "Run xcode-select --install, then rerun this command." >&2
  exit 1
fi
if ! command -v rsvg-convert >/dev/null || ! command -v ffmpeg >/dev/null; then
  if ! command -v brew >/dev/null; then
    echo "Install Homebrew from https://brew.sh and rerun this command." >&2
    exit 1
  fi
  brew install librsvg ffmpeg
fi

# Keep the film's pinned compiler and generated sources separate from Adria.
revision=34aee4efba180cd961e19bf9f867f3abe26998d4
root=".bloodshot/$revision"
if [[ ! -d "$root/.git" ]]; then
  git init -q "$root"
fi
if [[ $(git -C "$root" rev-parse --verify HEAD 2>/dev/null || true) != "$revision" ]]; then
  git -C "$root" fetch --depth=1 https://github.com/anomalyco/bloodshot.git "$revision"
  git -C "$root" checkout --detach "$revision"
fi
unset BLOOD_BIN BLOOD_STD_STORE
if [[ ! -f "$root/.ready" ]]; then
  (cd "$root" && ./scripts/bloodshot setup --no-oidn)
  touch "$root/.ready"
fi
make BLOODSHOT="$root" render
open Adria.mp4
