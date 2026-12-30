#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
uuid=window-echo@omidkh68
mkdir -p dist
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
mkdir -p "$stage/src" "$stage/schemas"
cp metadata.json extension.js prefs.js LICENSE "$stage/"
cp src/policy.js src/tiling.js "$stage/src/"
cp schemas/*.xml "$stage/schemas/"
glib-compile-schemas --strict "$stage/schemas"
rm -f "dist/$uuid.zip"
(cd "$stage" && zip -q -r "$OLDPWD/dist/$uuid.zip" .)
{
  printf '#!/usr/bin/env bash\n'
  printf "WINDOW_ECHO_EMBEDDED='"
  base64 -w0 "dist/$uuid.zip"
  printf "'\n"
  tail -n +2 scripts/install.sh
} > dist/window-echo-install.sh
chmod +x dist/window-echo-install.sh
unzip -t "dist/$uuid.zip"
bash -n dist/window-echo-install.sh
