#!/usr/bin/env bash
# Run from the checkout root after release-smoke.mjs --build.
set -euo pipefail
target=${1:?expected a preview target}
out=${RUNNER_TEMP:?}/preview
stage=$(mktemp -d "$RUNNER_TEMP/adria-preview.XXXXXX")
trap 'rm -rf "$stage"' EXIT
version=$(sed -n 's/.*<key>CFBundleShortVersionString<\/key><string>\([0-9.]*\)<\/string>.*/\1/p' deploy/Info.plist)
[[ -n "$version" && "$version" == "${PREVIEW_VERSION:-$version}" ]] || { echo "Preview version mismatch" >&2; exit 1; }
name=adria-v$version-preview-$target
package=$stage/$name
mkdir "$out" "$package" "$stage/check"
cp INSTALL.md "$package/"
node scripts/release-notices.mjs "$target" "$package"

case "$(uname -s)-$(uname -m):$target" in
  Linux-x86_64:linux-x86_64)
    checksum=(sha256sum)
    mkdir "$package/lib"
    cp adria "$package/"
    rsync -a --exclude=previews --exclude=frames --include='*/' --include='*.js' --include='*.json' --exclude='*' examples "$package/"
    cp .linux/lib/libwgpu_native.so "$package/lib/"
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
