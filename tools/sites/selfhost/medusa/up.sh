#!/usr/bin/env bash
# One command: Medusa v2 from source at the pinned tag, with Kesai source tags, no hosted
# services, on http://localhost:${MEDUSA_ADMIN_PORT:-3060}, backed by a `medusa` database in the
# shared kesai-pg (no second Postgres, no Redis: in-memory event bus, cache and locking).
# Built and run on the host: no container, so Docker memory stays free.
#
#   - the server runs the published @medusajs packages of the pinned tag from a small local app
#     (~/.cache/kesai-sites/medusa-app), on 127.0.0.1:${MEDUSA_SERVER_PORT:-13060};
#   - the admin dashboard runs from the checkout's own source (packages/admin/dashboard) under
#     Vite with the Kesai source-tag plugin, and proxies /admin and /auth to the server.
#
#   tools/sites/selfhost/medusa/up.sh            install (if needed), migrate, seed, start
#   tools/sites/selfhost/medusa/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('medusa.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${MEDUSA_SRC:-$HOME/.cache/kesai-sites/medusa}"
APP="${MEDUSA_APP:-$HOME/.cache/kesai-sites/medusa-app}"
PORT="${MEDUSA_ADMIN_PORT:-3060}"
SERVER_PORT="${MEDUSA_SERVER_PORT:-13060}"
STATE="$APP/.state"; mkdir -p "$STATE"
export MEDUSA_ADMIN_PORT="$PORT" MEDUSA_SERVER_PORT="$SERVER_PORT"

stop_one() {
  local f="$STATE/$1.pid"
  if [ -f "$f" ] && kill -0 "$(cat "$f")" 2>/dev/null; then
    pkill -P "$(cat "$f")" 2>/dev/null || true
    kill "$(cat "$f")" 2>/dev/null || true; sleep 1
  fi
  rm -f "$f"
}
stop() {
  stop_one admin; stop_one server
  # npx and Vite fork their own children: anything still serving our two ports is ours.
  for port in "$PORT" "$SERVER_PORT"; do
    for pid in $(lsof -ti "tcp:$port" -sTCP:LISTEN 2>/dev/null); do
      case "$(ps -o command= -p "$pid")" in
        *medusa*|*vite.kesai*) kill "$pid" 2>/dev/null || true ;;
      esac
    done
  done
}
if [ "${1:-}" = "--down" ]; then stop; echo "Medusa stopped"; exit 0; fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
if [ "$actual" != "$COMMIT" ]; then
  echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1
fi

# 2. The local server app: the published packages of the same release.
mkdir -p "$APP"
cp "$here/app/package.json" "$here/app/medusa-config.ts" "$here/app/tsconfig.json" "$APP/"
mkdir -p "$APP/src/scripts"
cp "$here/seed/seed.ts" "$APP/src/scripts/kesai-seed.ts"
printf 'DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5439/medusa\nMEDUSA_DISABLE_TELEMETRY=true\nPORT=%s\n' \
  "$SERVER_PORT" > "$APP/.env"
stamp="$(shasum "$here/app/package.json" | cut -c1-40)"
if [ ! -x "$APP/node_modules/.bin/medusa" ] || [ "$(cat "$APP/.kesai-installed" 2>/dev/null)" != "$stamp" ]; then
  # cva (Medusa UI's) asks for TypeScript 6+ as an optional peer; the app keeps 5.9.
  (cd "$APP" && npm install --no-audit --no-fund --legacy-peer-deps > install.log 2>&1)
  echo "$stamp" > "$APP/.kesai-installed"
fi

# 3. Its own database in kesai-pg, migrated.
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='medusa'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres medusa
(cd "$APP" && npx medusa db:migrate > "$STATE/migrate.log" 2>&1) \
  || { tail -20 "$STATE/migrate.log"; exit 1; }

# 4. Fictional seed (idempotent: only when the Kesai store does not exist yet) and the local
#    admin (loopback only, never a real account).
(cd "$APP" && npx medusa exec ./src/scripts/kesai-seed.ts > "$STATE/seed.log" 2>&1) \
  || { tail -30 "$STATE/seed.log"; exit 1; }
(cd "$APP" && npx medusa user -e admin@kesai.example -p kesai-local-admin > "$STATE/user.log" 2>&1) \
  || grep -qi "already exists" "$STATE/user.log" || { tail -10 "$STATE/user.log"; exit 1; }

# 5. Overlay on the checkout, then serve both on loopback, fully detached.
"$here/overlay/apply.sh" "$SRC" "$APP"
stop
(cd "$APP" && PORT="$SERVER_PORT" nohup npx medusa start --port "$SERVER_PORT" < /dev/null > "$STATE/server.log" 2>&1 & echo $! > "$STATE/server.pid")
(cd "$SRC/packages/admin/dashboard" && nohup ../../../node_modules/.bin/vite --config vite.kesai.config.mts \
  < /dev/null > "$STATE/admin.log" 2>&1 & echo $! > "$STATE/admin.pid")
for _ in $(seq 1 90); do
  curl -sf -o /dev/null "http://127.0.0.1:$SERVER_PORT/health" \
    && curl -sf -o /dev/null "http://127.0.0.1:$PORT/" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$SERVER_PORT/health" || { tail -20 "$STATE/server.log"; exit 1; }
curl -sf -o /dev/null "http://127.0.0.1:$PORT/" || { tail -20 "$STATE/admin.log"; exit 1; }
echo "Medusa $TAG admin on http://localhost:$PORT (server on $SERVER_PORT)"
