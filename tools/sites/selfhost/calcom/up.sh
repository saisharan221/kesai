#!/usr/bin/env bash
# One command: Cal.com's web app from source at the pinned tag, with Kesai source tags, every
# outside integration off, on http://localhost:${CALCOM_PORT:-3050}, backed by a `calcom` database
# in the shared kesai-pg (no second Postgres). Built and run on the host: no container, so Docker
# memory stays free. Only apps/web is built (plus the tRPC package it imports), never the API,
# website or console apps.
#
#   tools/sites/selfhost/calcom/up.sh            build (if needed), migrate, seed, start
#   tools/sites/selfhost/calcom/up.sh --rebuild  force a fresh build
#   tools/sites/selfhost/calcom/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('calcom.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${CALCOM_SRC:-$HOME/.cache/kesai-sites/calcom}"
PORT="${CALCOM_PORT:-3050}"
# Cal.com's Docker image uses Node 20; Node 24 builds and runs it too. Homebrew's node@24 if
# present, else whatever `node` is on PATH.
[ -x /opt/homebrew/opt/node@24/bin/node ] && export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
YARN=(node "$SRC/.yarn/releases/yarn-4.12.0.cjs") # the repo pins yarn 4.12.0 in .yarn/releases
STATE="$here/.state"; mkdir -p "$STATE"

stop() {
  if [ -f "$STATE/calcom.pid" ] && kill -0 "$(cat "$STATE/calcom.pid")" 2>/dev/null; then
    pkill -P "$(cat "$STATE/calcom.pid")" 2>/dev/null || true
    kill "$(cat "$STATE/calcom.pid")"; sleep 1
  fi
  rm -f "$STATE/calcom.pid"
}
if [ "${1:-}" = "--down" ]; then stop; echo "Cal.com stopped"; exit 0; fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
if [ "$actual" != "$COMMIT" ]; then
  echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1
fi

# 2. Its own database in kesai-pg.
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='calcom'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres calcom

# 3. Overlay (local .env with every integration off), install, migrate, then the web build.
"$here/overlay/apply.sh" "$SRC"
set -a; . "$SRC/.env"; set +a
export NODE_OPTIONS=--max-old-space-size=6144 NEXT_TELEMETRY_DISABLED=1
[ -d "$SRC/node_modules/.prisma" ] || [ -d "$SRC/node_modules/next" ] || (cd "$SRC" && "${YARN[@]}" install)
(cd "$SRC/packages/prisma" && "${YARN[@]}" prisma migrate deploy)
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$SRC/apps/web/.next/BUILD_ID" ] \
  || [ "$(cat "$SRC/apps/web/.next/.kesai-commit" 2>/dev/null)" != "$COMMIT" ]; then
  (cd "$SRC" && "${YARN[@]}" workspace @calcom/trpc run build)
  (cd "$SRC/apps/web" && node scripts/copy-app-store-static.js \
    && env -u NODE_PATH NODE_ENV=production npx next build)
  echo "$COMMIT" > "$SRC/apps/web/.next/.kesai-commit"
fi

# 4. Fictional seed (replaces its own host on every run).
(cd "$here/../.." && bun run selfhost/calcom/seed/seed.ts)

# 5. Serve it on loopback.
stop
# Fully detached (no inherited stdin/stdout), so a caller's pipe is not held open.
(cd "$SRC/apps/web" && NODE_ENV=production nohup npx next start -H 127.0.0.1 -p "$PORT" \
  < /dev/null > "$STATE/calcom.log" 2>&1 & echo $! > "$STATE/calcom.pid")
for _ in $(seq 1 90); do
  curl -sf -o /dev/null "http://127.0.0.1:$PORT/auth/login" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/auth/login" || { tail -20 "$STATE/calcom.log"; exit 1; }
echo "Cal.com $TAG on http://localhost:$PORT"
