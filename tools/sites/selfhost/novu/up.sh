#!/usr/bin/env bash
# One command: Novu Community Edition from source at the pinned tag, with Kesai source tags and no
# hosted services, on http://localhost:${NOVU_PORT:-3170}. MongoDB and Redis are the compose project
# kesai-novu; the API, worker and Vite dashboard run on the host. enterprise/ is never enabled.
#
#   tools/sites/selfhost/novu/up.sh            install and build (if needed), seed, start
#   tools/sites/selfhost/novu/up.sh --down     stop and remove
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('novu.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${NOVU_SRC:-$HOME/.cache/kesai-sites/novu}"
export NOVU_PORT="${NOVU_PORT:-3170}" NOVU_API_PORT="${NOVU_API_PORT:-13170}"
STATE="$here/.state"; mkdir -p "$STATE"
pn() { HUSKY=0 NX_DAEMON=false NX_NO_CLOUD=true npx -y pnpm@11.28.2 "$@"; }

stop() {
  for name in web worker api; do
    f="$STATE/$name.pid"
    if [ -f "$f" ] && kill -0 "$(cat "$f")" 2>/dev/null; then
      pkill -P "$(cat "$f")" 2>/dev/null || true
      kill "$(cat "$f")" 2>/dev/null || true; sleep 1
    fi
    rm -f "$f"
  done
}
if [ "${1:-}" = "--down" ]; then
  stop; docker compose -p kesai-novu -f compose.yml down -v; echo "Novu stopped"; exit 0
fi

# 1. Source at the pinned commit, verified, then built.
[ -d "$SRC/.git" ] || git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
actual="$(git -C "$SRC" rev-parse HEAD)"
[ "$actual" = "$COMMIT" ] || { echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1; }
[ -d "$SRC/node_modules" ] || (cd "$SRC" && pn install --frozen-lockfile)
[ -f "$SRC/apps/worker/dist/main.js" ] || (cd "$SRC" && pn nx run-many --target=build \
  --projects=@novu/api-service,@novu/worker,@novu/react,@novu/js,@novu/framework,@novu/maily-core)

# 2. Its own MongoDB and Redis.
docker compose -p kesai-novu -f compose.yml up -d --wait

# 3. Overlay: source tags in the dashboard.
cp overlay/vite.kesai.config.mts "$SRC/apps/dashboard/"
mkdir -p "$SRC/apps/dashboard/kesai"
cp ../shared/kesai-source-tags.mjs ../shared/kesai-source-tags-loader.cjs "$SRC/apps/dashboard/kesai/"

# 4. Serve on loopback. The keys below only protect this throwaway database of made-up values.
stop
api_env=(NODE_ENV=local LOG_LEVEL=info IS_SELF_HOSTED=true NOVU_ENTERPRISE=false
  MONGO_URL=mongodb://127.0.0.1:17170/novu-db MONGO_MAX_POOL_SIZE=20
  REDIS_HOST=127.0.0.1 REDIS_PORT=16170 REDIS_DB_INDEX=2
  REDIS_CACHE_SERVICE_HOST=127.0.0.1 REDIS_CACHE_SERVICE_PORT=16170
  IS_IN_MEMORY_CLUSTER_MODE_ENABLED=false REDIS_PASSWORD= REDIS_CACHE_PASSWORD= REDIS_PREFIX= WORKER_DEFAULT_CONCURRENCY=5
  JWT_SECRET=kesai-local-only-not-a-real-secret
  STORE_ENCRYPTION_KEY=00112233445566778899aabbccddeeff
  NOVU_SECRET_KEY=kesai-local-only NEW_RELIC_ENABLED=false DISABLE_USER_REGISTRATION=false
  API_ROOT_URL="http://localhost:$NOVU_API_PORT" FRONT_BASE_URL="http://localhost:$NOVU_PORT"
  DASHBOARD_URL="http://localhost:$NOVU_PORT"
  S3_LOCAL_STACK=http://127.0.0.1:1 S3_BUCKET_NAME=none S3_REGION=us-east-1
  AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test)
(cd "$SRC/apps/api" && env -u NODE_PATH "${api_env[@]}" PORT="$NOVU_API_PORT" \
  nohup node dist/main.js < /dev/null > "$STATE/api.log" 2>&1 & echo $! > "$STATE/api.pid")
(cd "$SRC/apps/worker" && env -u NODE_PATH "${api_env[@]}" PORT=13171 \
  nohup node dist/main.js < /dev/null > "$STATE/worker.log" 2>&1 & echo $! > "$STATE/worker.pid")
(cd "$SRC/apps/dashboard" && env VITE_SELF_HOSTED=true VITE_NOVU_ENTERPRISE=false \
  VITE_API_HOSTNAME="http://localhost:$NOVU_API_PORT" VITE_WEBSOCKET_HOSTNAME=http://localhost:13172 \
  VITE_DASHBOARD_URL="http://localhost:$NOVU_PORT" \
  nohup node_modules/.bin/vite --config vite.kesai.config.mts \
  < /dev/null > "$STATE/web.log" 2>&1 & echo $! > "$STATE/web.pid")
for _ in $(seq 1 120); do
  curl -sf -m 5 -o /dev/null "http://127.0.0.1:$NOVU_API_PORT/v1/health-check" && break
  sleep 1
done
curl -sf -m 5 -o /dev/null "http://127.0.0.1:$NOVU_API_PORT/v1/health-check" || { tail -30 "$STATE/api.log"; exit 1; }

# 5. Fictional seed (idempotent: only on an empty instance).
(cd "$here/../.." && bun run selfhost/novu/seed/seed.ts)
# Mark the built-in in-app channel connected, so the setup checklist does not open over captures.
docker compose -p kesai-novu -f "$here/compose.yml" exec -T mongodb mongosh --quiet novu-db \
  --eval 'db.integrations.updateMany({ providerId: "novu" }, { $set: { connected: true } })' >/dev/null
echo "Novu $TAG on http://localhost:$NOVU_PORT"
