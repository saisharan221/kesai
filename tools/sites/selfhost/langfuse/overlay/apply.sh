#!/usr/bin/env bash
# Put the Kesai source-tag overlay on a Langfuse checkout (idempotent). Local builds only: nothing
# here is committed to the checkout or pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <langfuse checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
web="$src/web"
if [ ! -f "$web/next.upstream.config.mjs" ]; then
  git -C "$src" diff --quiet -- web/next.config.mjs \
    || { echo "apply.sh: next.config.mjs has local edits; refusing" >&2; exit 1; }
  mv "$web/next.config.mjs" "$web/next.upstream.config.mjs"
fi
cp "$here/next.config.mjs" "$web/next.config.mjs"
mkdir -p "$web/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$here/../../shared/kesai-source-tags-loader.cjs" "$web/kesai/"
echo "overlay applied to $src"
