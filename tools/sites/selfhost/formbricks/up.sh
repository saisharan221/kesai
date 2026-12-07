#!/usr/bin/env bash
# One command: Formbricks' web app from source at the pinned tag, with Kesai source tags, every
# outside integration off, on http://localhost:${FORMBRICKS_PORT:-3090}, backed by a `formbricks`
# database in the shared kesai-pg. Built and run on the host. Formbricks 6 authorises every request
# through SpiceDB and caches in Valkey: those two run as compose project `kesai-formbricks`
# (memory-limited, loopback only, overlay/compose.yml). Hub and Cube (feedback records, analytics
# charts) are not run.
#
#   tools/sites/selfhost/formbricks/up.sh            build (if needed), migrate, seed, start
#   tools/sites/selfhost/formbricks/up.sh --rebuild  force a fresh build
#   tools/sites/selfhost/formbricks/up.sh --down     stop the app and the compose project
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('formbricks.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${FORMBRICKS_SRC:-$HOME/.cache/kesai-sites/formbricks}"
PORT="${FORMBRICKS_PORT:-3090}"
# The repo wants Node 24 and pnpm 11 (package.json engines / packageManager).
[ -x /opt/homebrew/opt/node@24/bin/node ] && export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
STATE="$here/.state"; mkdir -p "$STATE"
COMPOSE=(docker compose -f "$here/overlay/compose.yml" -p kesai-formbricks)

stop() {
  if [ -f "$STATE/formbricks.pid" ] && kill -0 "$(cat "$STATE/formbricks.pid")" 2>/dev/null; then
    pkill -P "$(cat "$STATE/formbricks.pid")" 2>/dev/null || true
    kill "$(cat "$STATE/formbricks.pid")"; sleep 1
  fi
  rm -f "$STATE/formbricks.pid"
}
if [ "${1:-}" = "--down" ]; then stop; "${COMPOSE[@]}" down; echo "Formbricks stopped"; exit 0; fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
if [ "$actual" != "$COMMIT" ]; then
  echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1
fi

# 2. Its own database in kesai-pg, and the two services it can't start without.
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='formbricks'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres formbricks
"${COMPOSE[@]}" up -d --wait

# 3. Overlay (local .env with every integration off), install, migrate.
"$here/overlay/apply.sh" "$SRC"
set -a; . "$SRC/.env"; set +a
# A caller's NODE_ENV=development or a foreign NODE_PATH breaks the production prerender (two
# Reacts); the build and the server get neither.
unset NODE_PATH; export NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
[ -d "$SRC/node_modules/.pnpm" ] || (cd "$SRC" && pnpm install --frozen-lockfile)
(cd "$SRC" && pnpm exec turbo run build --filter=@formbricks/database)
(cd "$SRC/packages/database" && node ./dist/scripts/apply-migrations.js)

# 4. The web build (turbo builds the packages it imports first).
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$SRC/apps/web/.next/BUILD_ID" ] \
  || [ "$(cat "$SRC/apps/web/.next/.kesai-commit" 2>/dev/null)" != "$COMMIT" ]; then
  (cd "$SRC" && pnpm exec turbo run build --filter=@formbricks/web)
  echo "$COMMIT" > "$SRC/apps/web/.next/.kesai-commit"
fi

# 5. Fictional seed with the checkout's own Prisma client (replaces its organisation on every
#    run), then SpiceDB: schema, and relationships backfilled from Postgres. SpiceDB keeps them in
#    memory, so this runs on every start.
cp "$here/seed/seed.ts" "$SRC/packages/database/src/kesai-seed.ts"
cp "$here/seed/host.ts" "$SRC/packages/database/src/kesai-host.ts"
(cd "$SRC/packages/database" && NODE_ENV=development pnpm exec tsx src/kesai-seed.ts)
(cd "$SRC" && pnpm authzed:upgrade prepare > "$STATE/authzed.log" && pnpm authzed:backfill --apply >> "$STATE/authzed.log")

# 6. Serve it on loopback.
stop
# Fully detached (no inherited stdin/stdout), so a caller's pipe is not held open.
(cd "$SRC/apps/web" && NODE_ENV=production nohup pnpm exec next start -H 127.0.0.1 -p "$PORT" \
  < /dev/null > "$STATE/formbricks.log" 2>&1 & echo $! > "$STATE/formbricks.pid")
for _ in $(seq 1 90); do
  curl -sf -o /dev/null "http://127.0.0.1:$PORT/auth/login" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/auth/login" || { tail -20 "$STATE/formbricks.log"; exit 1; }
echo "Formbricks $TAG on http://localhost:$PORT"
