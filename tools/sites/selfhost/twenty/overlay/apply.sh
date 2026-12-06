#!/usr/bin/env bash
# Put the Kesai source-tag overlay on a local Twenty checkout (idempotent). Local builds only:
# these files are never committed to the Twenty checkout and never pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <twenty checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
for pkg in twenty-front twenty-ui; do
  dir="$src/packages/$pkg"
  if [ ! -f "$dir/vite.upstream.config.ts" ]; then
    git -C "$src" diff --quiet -- "packages/$pkg/vite.config.ts" \
      || { echo "apply.sh: $pkg/vite.config.ts has local edits; refusing" >&2; exit 1; }
    mv "$dir/vite.config.ts" "$dir/vite.upstream.config.ts"
  fi
  cp "$here/vite.config.ts" "$dir/vite.config.ts"
  cp "$here/../../shared/kesai-source-tags.mjs" "$dir/kesai-source-tags.mjs"
done
echo "overlay applied to $src"
