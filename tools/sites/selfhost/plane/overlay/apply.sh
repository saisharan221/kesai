#!/usr/bin/env bash
# Put the Kesai source-tag overlay and a local-only env on a Plane checkout (idempotent).
# Local builds only: these files are never committed to the checkout and never pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <plane checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
web="$src/apps/web"
if [ ! -f "$web/vite.upstream.config.ts" ]; then
  git -C "$src" diff --quiet -- apps/web/vite.config.ts \
    || { echo "apply.sh: apps/web/vite.config.ts has local edits; refusing" >&2; exit 1; }
  mv "$web/vite.config.ts" "$web/vite.upstream.config.ts"
fi
cp "$here/vite.config.ts" "$web/vite.config.ts"
cp "$here/../../shared/kesai-source-tags.mjs" "$web/kesai-source-tags.mjs"
# upstream's vite config loads apps/web/.env with dotenv: the loopback API, nothing hosted.
cp "$here/web.env" "$web/.env"

# The source-tag plugin loads TypeScript from the repo root; pnpm keeps it under apps/web only.
[ -e "$src/node_modules/typescript" ] || ln -s ../apps/web/node_modules/typescript "$src/node_modules/typescript"
echo "overlay applied to $src"
