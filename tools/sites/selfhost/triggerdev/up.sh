#!/usr/bin/env bash
# One command: the Trigger.dev dashboard from source at the pinned tag, with Kesai source tags,
# on http://localhost:${TRIGGERDEV_PORT:-3150}. Postgres is a `triggerdev` database in the shared
# kesai-pg; ClickHouse and Redis are the compose project kesai-triggerdev. No workers, no
# Electric, no email, no outside service.
#
#   tools/sites/selfhost/triggerdev/up.sh            install (if needed), migrate, seed, start
#   tools/sites/selfhost/triggerdev/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('triggerdev.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${TRIGGERDEV_SRC:-$HOME/.cache/kesai-sites/triggerdev}"
PORT="${TRIGGERDEV_PORT:-3150}"
STATE="$here/.state"; mkdir -p "$STATE"
PNPM="npx -y pnpm@10.33.2"

stop() {
  f="$STATE/web.pid"
  if [ -f "$f" ] && kill -0 "$(cat "$f")" 2>/dev/null; then
    pkill -P "$(cat "$f")" 2>/dev/null || true
    kill "$(cat "$f")" 2>/dev/null || true; sleep 1
  fi
  rm -f "$f"
}
if [ "${1:-}" = "--down" ]; then
  stop; docker compose -p kesai-triggerdev -f compose.yml down -v; echo "Trigger.dev stopped"; exit 0
fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
[ "$actual" = "$COMMIT" ] || { echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1; }
[ -d "$SRC/node_modules" ] || (cd "$SRC" && $PNPM install --frozen-lockfile)

# 2. Overlay.
mkdir -p "$SRC/apps/webapp/kesai"
cp ../shared/kesai-source-tags.mjs overlay/kesai-vite.mjs "$SRC/apps/webapp/kesai/"
python3 overlay/apply.py "$SRC"

# 3. Databases. ClickHouse runs the goose "Up" sections of upstream's own migrations.
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='triggerdev'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres triggerdev
docker compose -p kesai-triggerdev -f compose.yml up -d --wait
ch() { docker compose -p kesai-triggerdev -f compose.yml exec -T clickhouse clickhouse-client --password password "$@"; }
if [ "$(ch -q "exists trigger_dev.task_runs_v2")" != "1" ]; then
  for f in "$SRC"/internal-packages/clickhouse/schema/*.sql; do
    awk '/\+goose [Dd]own/{exit} {print}' "$f" | ch --multiquery || { echo "migration failed: $f" >&2; exit 1; }
  done
fi

# 4. Environment: the schema's local defaults with our ports. Every secret is upstream's
#    placeholder and protects only this throwaway database of made-up values.
export DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5439/triggerdev?schema=public"
export DIRECT_URL="$DATABASE_URL"
export REMIX_APP_PORT="$PORT" APP_ORIGIN="http://localhost:$PORT" LOGIN_ORIGIN="http://localhost:$PORT"
export CLICKHOUSE_URL="http://default:password@127.0.0.1:18150"
export REDIS_HOST=127.0.0.1 REDIS_PORT=16150 REDIS_TLS_DISABLED=true
export RUN_REPLICATION_ENABLED=0 TRIGGER_TELEMETRY_DISABLED=1 NODE_ENV=development
export GOMEMLIMIT=1GiB NODE_OPTIONS="--max-old-space-size=4096"

cd "$SRC"
if [ ! -f "$STATE/built" ]; then
  $PNPM run db:migrate
  $PNPM exec turbo run build --filter="webapp^..." --concurrency=4
  touch "$STATE/built"
fi

# 5. Serve on loopback, then the fictional seed.
stop
(cd apps/webapp && nohup ../../node_modules/.bin/varlock run --inject vars -- node_modules/.bin/tsx ./server.ts < /dev/null > "$STATE/web.log" 2>&1 & echo $! > "$STATE/web.pid")
for _ in $(seq 1 300); do
  curl -sf -o /dev/null "http://127.0.0.1:$PORT/healthcheck" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/healthcheck" || { tail -30 "$STATE/web.log"; exit 1; }
(cd "$here/../.." && bun run selfhost/triggerdev/seed/seed.ts)
echo "Trigger.dev $TAG on http://localhost:$PORT"
