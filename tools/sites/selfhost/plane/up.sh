#!/usr/bin/env bash
# One command: Plane from source at the pinned tag, with Kesai source tags, no hosted services.
#   web  http://localhost:${PLANE_PORT:-3080}   (static client build, served on the host)
#   api  http://localhost:3085                  (Django under uvicorn, on the host)
#   worker                                      (Celery, on the host)
# Postgres is the shared kesai-pg (database `plane`). Redis, RabbitMQ and object storage run in
# the compose project kesai-plane with tight memory limits (compose.yml).
#
#   tools/sites/selfhost/plane/up.sh            build (if needed), migrate, seed, start
#   tools/sites/selfhost/plane/up.sh --rebuild  force a fresh web build
#   tools/sites/selfhost/plane/up.sh --down     stop everything, containers included
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('plane.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${PLANE_SRC:-$HOME/.cache/kesai-sites/plane}"
PORT="${PLANE_PORT:-3080}"
API_PORT=3085
PNPM=(npx -y pnpm@11.10.0) # package.json pins this exact pnpm in packageManager
UV=(uvx --from uv==0.12.21 uv) # apps/api/pyproject.toml pins this exact uv
STATE="$here/.state"; mkdir -p "$STATE"

stop_one() {
  local name="$1"
  if [ -f "$STATE/$name.pid" ] && kill -0 "$(cat "$STATE/$name.pid")" 2>/dev/null; then
    pkill -P "$(cat "$STATE/$name.pid")" 2>/dev/null || true
    kill "$(cat "$STATE/$name.pid")" 2>/dev/null || true
  fi
  rm -f "$STATE/$name.pid"
}
stop() { stop_one web; stop_one api; stop_one worker; sleep 1; }
if [ "${1:-}" = "--down" ]; then
  stop
  docker compose -f "$here/compose.yml" down
  echo "Plane stopped"; exit 0
fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
if [ "$actual" != "$COMMIT" ]; then
  echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1
fi

# 2. Supporting services, and Plane's own database in kesai-pg.
docker compose -f "$here/compose.yml" up -d
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='plane'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres plane

# 3. Dependencies, overlay, upstream's own build on the host.
[ -d "$SRC/node_modules" ] || (cd "$SRC" && "${PNPM[@]}" install --frozen-lockfile)
[ -x "$SRC/apps/api/.venv/bin/python" ] || (cd "$SRC/apps/api" && "${UV[@]}" sync --python 3.12)
"$here/overlay/apply.sh" "$SRC"
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$SRC/apps/web/build/client/index.html" ] \
  || [ "$(cat "$SRC/apps/web/build/.kesai-commit" 2>/dev/null)" != "$COMMIT" ]; then
  (cd "$SRC" && env -u NODE_PATH NODE_ENV=production "${PNPM[@]}" turbo run build --filter=web)
  echo "$COMMIT" > "$SRC/apps/web/build/.kesai-commit"
fi

# 4. Migrations, then the fictional seed (idempotent).
set -a; . "$here/overlay/api.env"; set +a
API=("$SRC/apps/api/.venv/bin/python" "$SRC/apps/api/manage.py")
(cd "$SRC/apps/api" && "${API[@]}" migrate --noinput >/dev/null && "${API[@]}" configure_instance >/dev/null \
  && "${API[@]}" collectstatic --noinput >/dev/null)

# 5. Serve it on loopback, fully detached (no inherited stdin/stdout).
stop
# `cd` first, then `nohup … &` on its own: $! is the server itself, and no subshell holds the
# caller's stdout open.
cd "$SRC/apps/api"
nohup .venv/bin/uvicorn plane.asgi:application --host 127.0.0.1 --port "$API_PORT" \
  < /dev/null > "$STATE/api.log" 2>&1 &
echo $! > "$STATE/api.pid"
nohup .venv/bin/celery -A plane worker -l warning --concurrency 2 --pool threads \
  < /dev/null > "$STATE/worker.log" 2>&1 &
echo $! > "$STATE/worker.pid"
nohup node "$here/overlay/serve.mjs" "$SRC/apps/web/build/client" "$PORT" \
  < /dev/null > "$STATE/web.log" 2>&1 &
echo $! > "$STATE/web.pid"
cd "$here"
for _ in $(seq 1 60); do
  curl -sf -o /dev/null "http://127.0.0.1:$API_PORT/api/instances/" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$API_PORT/api/instances/" || { tail -20 "$STATE/api.log"; exit 1; }

(cd "$SRC/apps/api" && "${API[@]}" shell --no-startup -i python < "$here/seed/seed.py" \
  && "${API[@]}" clear_cache >/dev/null) # the instance check above was cached before the seed

for _ in $(seq 1 30); do curl -sf -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 1; done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/" || { tail -20 "$STATE/web.log"; exit 1; }
echo "Plane $TAG on http://localhost:$PORT (api :$API_PORT)"
