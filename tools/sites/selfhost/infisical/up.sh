#!/usr/bin/env bash
# One command: Infisical from source at the pinned tag, with Kesai source tags, no hosted services,
# on http://localhost:${INFISICAL_PORT:-3100}. Postgres is an `infisical` database in the shared
# kesai-pg; Redis is the compose project kesai-infisical (256 MB). The API (tsx) and the Vite
# frontend run on the host.
#
#   tools/sites/selfhost/infisical/up.sh            install (if needed), migrate, seed, start
#   tools/sites/selfhost/infisical/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('infisical.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${INFISICAL_SRC:-$HOME/.cache/kesai-sites/infisical}"
export INFISICAL_PORT="${INFISICAL_PORT:-3100}" INFISICAL_API_PORT="${INFISICAL_API_PORT:-13100}"
STATE="$here/.state"; mkdir -p "$STATE"

stop() {
  for name in web api; do
    f="$STATE/$name.pid"
    if [ -f "$f" ] && kill -0 "$(cat "$f")" 2>/dev/null; then
      pkill -P "$(cat "$f")" 2>/dev/null || true
      kill "$(cat "$f")" 2>/dev/null || true; sleep 1
    fi
    rm -f "$f"
  done
}
if [ "${1:-}" = "--down" ]; then
  stop; docker compose -p kesai-infisical -f compose.yml down; echo "Infisical stopped"; exit 0
fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
[ "$actual" = "$COMMIT" ] || { echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1; }
for d in backend frontend; do
  [ -d "$SRC/$d/node_modules" ] || (cd "$SRC/$d" && npm ci --no-audit --no-fund)
done

# The ODBC driver (used only by some secret-rotation targets) links against a system unixodbc.
# Where that is absent, stub the module in this local checkout rather than installing anything.
if ! (cd "$SRC/backend" && node -e "require('odbc')" 2>/dev/null); then
  echo "module.exports = {};" > "$SRC/backend/node_modules/odbc/lib/odbc.js"
fi

# 2. Its own database in kesai-pg, and its own Redis.
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='infisical'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres infisical
docker compose -p kesai-infisical -f compose.yml up -d --wait

# 3. Overlay.
cp overlay/vite.kesai.config.mts "$SRC/frontend/"
mkdir -p "$SRC/frontend/kesai"
cp ../shared/kesai-source-tags.mjs ../shared/kesai-source-tags-loader.cjs "$SRC/frontend/kesai/"

# 4. Serve on loopback. The API migrates on boot. The keys below only protect this throwaway
#    local database of made-up values; no SMTP, telemetry or outside service is configured.
stop
(cd "$SRC/backend" && env -u NODE_PATH NODE_ENV=development HOST=127.0.0.1 PORT="$INFISICAL_API_PORT" \
  DB_CONNECTION_URI=postgres://postgres:postgres@127.0.0.1:5439/infisical \
  REDIS_URL=redis://127.0.0.1:16100 \
  ENCRYPTION_KEY=00112233445566778899aabbccddeeff \
  AUTH_SECRET=kesai-local-only-auth-secret-not-a-real-one \
  SITE_URL="http://localhost:$INFISICAL_PORT" TELEMETRY_ENABLED=false \
  nohup node_modules/.bin/tsx ./src/main.ts < /dev/null > "$STATE/api.log" 2>&1 & echo $! > "$STATE/api.pid")
(cd "$SRC/frontend" && nohup node_modules/.bin/vite --config vite.kesai.config.mts \
  < /dev/null > "$STATE/web.log" 2>&1 & echo $! > "$STATE/web.pid")
for _ in $(seq 1 300); do
  curl -sf -o /dev/null "http://127.0.0.1:$INFISICAL_API_PORT/api/status" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$INFISICAL_API_PORT/api/status" || { tail -30 "$STATE/api.log"; exit 1; }

# 5. Fictional seed (idempotent: only on an empty instance).
(cd "$here/../.." && bun run selfhost/infisical/seed/seed.ts)
echo "Infisical $TAG on http://localhost:$INFISICAL_PORT"
