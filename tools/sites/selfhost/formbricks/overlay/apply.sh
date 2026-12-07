#!/usr/bin/env bash
# Put the Kesai source-tag overlay and a local-only env on a Formbricks checkout (idempotent).
# Local builds only: these files are never committed to the checkout and never pushed anywhere.
set -euo pipefail
src="${1:?usage: apply.sh <formbricks checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
web="$src/apps/web"
if [ ! -f "$web/next.upstream.config.mjs" ]; then
  git -C "$src" diff --quiet -- apps/web/next.config.mjs \
    || { echo "apply.sh: apps/web/next.config.mjs has local edits; refusing" >&2; exit 1; }
  mv "$web/next.config.mjs" "$web/next.upstream.config.mjs"
fi
cp "$here/next.config.mjs" "$web/next.config.mjs"
mkdir -p "$web/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$here/../../shared/kesai-source-tags-loader.cjs" "$web/kesai/"
# One obsolete migration (2024-10, tables dropped again in 2025-09) creates the pgvector
# extension, which the shared kesai-pg (stock postgres:17) doesn't ship. Locally only, its two
# vector columns become bytea and the extension line goes; the tables are dropped by a later
# migration either way, and nothing at the pinned commit reads them.
mig="$src/packages/database/migration/20241017124431_add_documents_and_insights/migration.sql"
sed -i '' -e '/CREATE EXTENSION IF NOT EXISTS "vector"/d' -e 's/vector(512)/bytea/g' "$mig"
# dotenv (next.config, prisma, scripts) reads the root .env: the local database, every outside
# integration off.
cp "$here/env.local" "$src/.env"
echo "overlay applied to $src"
