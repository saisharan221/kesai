#!/usr/bin/env bash
# One command: Langfuse from source at the pinned tag, with Kesai source tags, no hosted services,
# on http://localhost:${LANGFUSE_PORT:-3160}. Postgres is a `langfuse` database in the shared
# kesai-pg; ClickHouse, Redis and MinIO are the compose project kesai-langfuse (capped under 2 GB).
# Web and worker run on the host. The worker's Rust addon and ClickHouse's migration tool use a
# contained toolchain under ~/.cache/kesai-sites/langfuse-tools.
#
#   tools/sites/selfhost/langfuse/up.sh            build (if needed), migrate, start, seed
#   tools/sites/selfhost/langfuse/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('langfuse.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${LANGFUSE_SRC:-$HOME/.cache/kesai-sites/langfuse}"
T="$HOME/.cache/kesai-sites/langfuse-tools"
export LANGFUSE_PORT="${LANGFUSE_PORT:-3160}"
STATE="$here/.state"; mkdir -p "$STATE"

stop() {
  for name in web worker; do
    f="$STATE/$name.pid"
    if [ -f "$f" ] && kill -0 "$(cat "$f")" 2>/dev/null; then
      pkill -P "$(cat "$f")" 2>/dev/null || true
      kill "$(cat "$f")" 2>/dev/null || true; sleep 1
    fi
    rm -f "$f"
  done
}
if [ "${1:-}" = "--down" ]; then
  stop; docker compose -f compose.yml down -v; echo "Langfuse stopped"; exit 0
fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
[ "$actual" = "$COMMIT" ] || { echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1; }

# 2. Contained tools: pnpm, golang-migrate, Rust.
mkdir -p "$T/bin"
[ -x "$T/node_modules/.bin/pnpm" ] || npm i --prefix "$T" pnpm@12.23.0 >/dev/null
[ -x "$T/bin/migrate" ] || curl -sSfL \
  https://github.com/golang-migrate/migrate/releases/download/v4.18.3/migrate.darwin-arm64.tar.gz \
  | tar -xz -C "$T/bin" migrate
export RUSTUP_HOME="$T/rustup" CARGO_HOME="$T/cargo"
if [ ! -x "$CARGO_HOME/bin/cargo" ]; then
  curl -sSf https://static.rust-lang.org/rustup/dist/aarch64-apple-darwin/rustup-init -o "$T/rustup-init"
  chmod +x "$T/rustup-init" && "$T/rustup-init" -y --no-modify-path --profile minimal
fi
export PATH="$CARGO_HOME/bin:$T/node_modules/.bin:$T/bin:/opt/homebrew/opt/node@24/bin:$PATH"

# 3. Services, database, overlay.
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='langfuse'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres langfuse
docker compose -f compose.yml up -d
for _ in $(seq 1 60); do curl -sf -o /dev/null http://127.0.0.1:3162/ping && break; sleep 1; done
./overlay/apply.sh "$SRC"
source "$here/env.sh"

# 4. Install, migrate, build.
[ -d "$SRC/node_modules" ] || (cd "$SRC" && pnpm install --frozen-lockfile)
(cd "$SRC/packages/shared" && pnpm exec prisma generate --no-hints && pnpm exec prisma migrate deploy \
  && sh clickhouse/scripts/up.sh)
if [ ! -f "$SRC/web/.next/BUILD_ID" ] || [ ! -f "$SRC/worker/dist/index.js" ]; then
  (cd "$SRC" && env NODE_ENV=production NEXT_IGNORE_BUILD_ERRORS=true NODE_OPTIONS=--max-old-space-size=8192 \
    pnpm turbo run build --filter=web --filter=worker --env-mode=loose)
fi

# 5. Serve on loopback, then the fictional seed.
stop
(cd "$SRC/web" && NODE_ENV=production nohup node_modules/.bin/next start -H 127.0.0.1 -p "$LANGFUSE_PORT" \
  < /dev/null > "$STATE/web.log" 2>&1 & echo $! > "$STATE/web.pid")
(cd "$SRC/worker" && NODE_ENV=production PORT=3161 HOSTNAME=127.0.0.1 nohup node dist/index.js \
  < /dev/null > "$STATE/worker.log" 2>&1 & echo $! > "$STATE/worker.pid")
for _ in $(seq 1 120); do
  curl -sf -o /dev/null "http://127.0.0.1:$LANGFUSE_PORT/api/public/health" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$LANGFUSE_PORT/api/public/health" || { tail -30 "$STATE/web.log"; exit 1; }
(cd "$here/../.." && bun run selfhost/langfuse/seed/seed.ts)
echo "Langfuse $TAG on http://localhost:$LANGFUSE_PORT"
