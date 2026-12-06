#!/usr/bin/env bash
# Put the Kesai source-tag overlay and a local-only env on an Excalidraw checkout (idempotent).
# Local builds only: these files are never committed to the checkout and never pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <excalidraw checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
app="$src/excalidraw-app"
# Earlier overlay versions used vite.upstream.config.mts; keep one copy of upstream's config.
[ -f "$app/vite.upstream.config.mts" ] && mv "$app/vite.upstream.config.mts" "$app/vite.upstream.config.ts"
if [ ! -f "$app/vite.upstream.config.ts" ]; then
  git -C "$src" diff --quiet -- excalidraw-app/vite.config.mts \
    || { echo "apply.sh: excalidraw-app/vite.config.mts has local edits; refusing" >&2; exit 1; }
  mv "$app/vite.config.mts" "$app/vite.upstream.config.ts"
fi
cp "$here/vite.config.mts" "$app/vite.config.mts"
cp "$here/../../shared/kesai-source-tags.mjs" "$app/kesai-source-tags.mjs"
# Vite merges .env.production.local over .env.production: point every hosted service (share
# links, collaboration, AI, libraries, Plus) at nothing, so the local build never calls them.
cp "$here/env.production.local" "$src/.env.production.local"
echo "overlay applied to $src"
