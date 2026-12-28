#!/bin/bash
set -euo pipefail
stage=$(mktemp -d .adria-build/bundle.XXXXXX)
trap 'rm -rf "$stage"' EXIT
contents="$stage/Adria.app/Contents"
icons="$stage/Adria.iconset"
mkdir -p "$contents/MacOS" "$contents/Resources" "$icons"
cp adria "$contents/MacOS/Adria"
cp deploy/Info.plist "$contents/"
rsync -a --exclude=previews --exclude=frames --include='*/' --include='*.js' --include='*.json' --exclude='*' examples "$contents/Resources/"
for size in 16 32 128 256 512; do
    sips -Z "$size" deploy/adria-1024.png --out "$icons/icon_${size}x${size}.png" >/dev/null
    sips -Z "$((size*2))" deploy/adria-1024.png --out "$icons/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$icons" -o "$contents/Resources/Adria.icns"
codesign --force --sign - "$stage/Adria.app"
rsync -a --delete "$stage/Adria.app/" .adria-build/Adria.app/
codesign --verify .adria-build/Adria.app
echo 'Built .adria-build/Adria.app'
