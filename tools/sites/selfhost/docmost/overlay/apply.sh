#!/usr/bin/env bash
# Put the Kesai source-tag overlay and a local-only env on a Docmost checkout (idempotent).
# Local builds only: these files are never committed to the checkout and never pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <docmost checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
client="$src/apps/client"
if [ ! -f "$client/vite.upstream.config.ts" ]; then
  git -C "$src" diff --quiet -- apps/client/vite.config.ts \
    || { echo "apply.sh: vite.config.ts has local edits; refusing" >&2; exit 1; }
  mv "$client/vite.config.ts" "$client/vite.upstream.config.ts"
fi
cp "$here/vite.config.ts" "$client/vite.config.ts"
mkdir -p "$client/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$client/kesai/"
cp "$here/env.local" "$src/.env"
echo "overlay applied to $src"
