#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --test tests/*.test.js
node --check extension.js
node --check prefs.js
node --check src/policy.js
node --check src/tiling.js
glib-compile-schemas --strict --dry-run schemas
for file in scripts/*.sh; do bash -n "$file"; done
python3 -m json.tool metadata.json >/dev/null
