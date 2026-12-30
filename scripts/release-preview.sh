#!/usr/bin/env bash
# Run from the checkout root after release-smoke.mjs --build.
set -euo pipefail
target=${1:?expected a preview target}
out=${RUNNER_TEMP:?}/preview
stage=$(mktemp -d "$RUNNER_TEMP/adria-preview.XXXXXX")
trap 'rm -rf "$stage"' EXIT
name=adria-v0.1.0-preview-$target
package=$stage/$name
mkdir "$out" "$package" "$stage/check" "$package/licenses"
cp LICENSE "$package/"
cp docs/assets/live/{LICENSE,LUCIDE}.txt "$package/licenses/"

# These MIT texts match Blood's verbatim except for the copyright line.
# PsychoScript at the build-worker.mjs revision has the same notice as Blood.
mit_notice() {
  grep -Fxq 'Copyright (c) 2026 Anomaly' docs/assets/live/LICENSE.txt
  sed "s/^Copyright (c) 2026 Anomaly$/Copyright (c) $2/" docs/assets/live/LICENSE.txt > "$package/licenses/$1.txt"
}
cp docs/assets/live/LICENSE.txt "$package/licenses/PsychoScript.txt"
# cfworker/cfworker@2469ac93befbd7540150676f107b1d2c90a953c8/LICENSE.md
mit_notice cfworker-json-schema '2020 Jeremy Danyow'

case "$(uname -s)-$(uname -m):$target" in
  Linux-x86_64:linux-x86_64)
    checksum=(sha256sum)
    mkdir "$package/lib"
    cp adria "$package/"
    rsync -a --exclude=previews --exclude=frames --include='*/' --include='*.js' --include='*.json' --exclude='*' examples "$package/"
    cp .linux/lib/libwgpu_native.so "$package/lib/"
    # gfx-rs/wgpu-native@v29.0.1.1/LICENSE.MIT
    mit_notice wgpu-native '2021 The gfx-rs developers'
    patchelf --set-rpath '$ORIGIN/lib' "$package/adria"
    ;;
  Darwin-arm64:macos-arm64)
    checksum=(shasum -a 256)
    cp -R .adria-build/Adria.app "$package/"
    ;;
  *) echo "Unsupported host or target: $target" >&2; exit 1 ;;
esac

archive=$name.tar.gz
COPYFILE_DISABLE=1 tar -czf "$out/$archive" -C "$stage" "$name"
(
  cd "$out"
  "${checksum[@]}" "$archive" | tee "$archive.sha256"
  "${checksum[@]}" -c "$archive.sha256"
)
tar -xzf "$out/$archive" -C "$stage/check"
extracted=$stage/check/$name
if [[ $target == linux-x86_64 ]]; then
  ldd "$extracted/adria" | grep -F "libwgpu_native.so => $extracted/lib/libwgpu_native.so "
  node scripts/release-smoke.mjs --binary "$extracted/adria"
else
  codesign --verify --strict "$extracted/Adria.app"
  node scripts/release-smoke.mjs --desktop --binary "$extracted/Adria.app/Contents/MacOS/Adria"
fi
