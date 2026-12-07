#!/usr/bin/env bash
# Put the Kesai source-tag overlay on a Medusa checkout (idempotent). Local builds only: these
# files are never committed to the checkout and never pushed anywhere.
#   apply.sh <medusa checkout> <local app with node_modules>
set -euo pipefail
src="${1:?usage: apply.sh <medusa checkout> <app dir>}"
app="${2:?usage: apply.sh <medusa checkout> <app dir>}"
here="$(cd "$(dirname "$0")" && pwd)"
dash="$src/packages/admin/dashboard"
cp "$here/vite.kesai.config.mts" "$dash/vite.kesai.config.mts"
mkdir -p "$dash/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$here/../../shared/kesai-source-tags-loader.cjs" "$dash/kesai/"
# The checkout has no install of its own (no yarn install of the whole monorepo): it resolves
# packages from the local app, which pins the same release (@medusajs/dashboard 2.23.2 and its
# dependencies).
ln -sfn "$app/node_modules" "$src/node_modules"
echo "overlay applied to $src"
