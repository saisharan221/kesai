#!/usr/bin/env bash
# Put the Kesai source-tag overlay and a local-only env on a Cal.com checkout (idempotent).
# Local builds only: these files are never committed to the checkout and never pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <cal.com checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
web="$src/apps/web"
if [ ! -f "$web/next.upstream.config.ts" ]; then
  git -C "$src" diff --quiet -- apps/web/next.config.ts \
    || { echo "apply.sh: apps/web/next.config.ts has local edits; refusing" >&2; exit 1; }
  mv "$web/next.config.ts" "$web/next.upstream.config.ts"
fi
cp "$here/next.config.ts" "$web/next.config.ts"
mkdir -p "$web/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$here/../../shared/kesai-source-tags-loader.cjs" "$web/kesai/"
# dotenv (next.config, prisma, scripts) reads the root .env: the local database, every outside
# integration off.
cp "$here/env.local" "$src/.env"
echo "overlay applied to $src"
