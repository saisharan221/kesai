#!/usr/bin/env bash
# Put the Kesai source-tag overlay and a local-only env on an Umami checkout (idempotent).
# Local builds only: these files are never committed to the checkout and never pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <umami checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
if [ ! -f "$src/next.upstream.config.ts" ]; then
  git -C "$src" diff --quiet -- next.config.ts \
    || { echo "apply.sh: next.config.ts has local edits; refusing" >&2; exit 1; }
  mv "$src/next.config.ts" "$src/next.upstream.config.ts"
fi
cp "$here/next.config.ts" "$src/next.config.ts"
mkdir -p "$src/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$here/../../shared/kesai-source-tags-loader.cjs" "$src/kesai/"
# dotenv (next.config, scripts) reads .env: the local database and every hosted service off.
cp "$here/env.local" "$src/.env"
echo "overlay applied to $src"
