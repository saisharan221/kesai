#!/usr/bin/env bash
# Rocket.Chat from source at the pinned tag, with Kesai source tags, no hosted services, on
# http://localhost:${ROCKETCHAT_PORT:-3130}. The Meteor server and Vite client build run on the
# host; only MongoDB runs in Docker (compose project kesai-rocketchat).
#
#   up.sh            build (if needed), start, seed
#   up.sh --rebuild  force a fresh client build
#   up.sh --down     stop the server and remove MongoDB with its volume
#
# Needs Node 24 on PATH (or NODE_BIN) and Meteor (`npx meteor@3.5.2`).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
lock() { python3 -c "import json,sys;print(json.load(open('$here/rocketchat.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${ROCKETCHAT_SRC:-$HOME/.cache/kesai-sites/rocketchat}"
PORT="${ROCKETCHAT_PORT:-3130}"
STATE="$here/.state"; mkdir -p "$STATE"
export PATH="${NODE_BIN:-$HOME/.cache/kesai-sites/rocketchat-tools/node-v24.15.0-darwin-arm64/bin}:$HOME/.meteor:$PATH"
export TURBO_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1 METEOR_DISABLE_OPTIMISTIC_CACHING=1

stop() {
  if [ -f "$STATE/server.pid" ] && kill -0 "$(cat "$STATE/server.pid")" 2>/dev/null; then
    # Its own process group (set -m below): meteor, the app node process and the build tool.
    kill -- "-$(cat "$STATE/server.pid")" 2>/dev/null || true; sleep 3
  fi
  rm -f "$STATE/server.pid"
}
if [ "${1:-}" = "--down" ]; then
  stop; docker compose -f "$here/compose.yml" down -v; echo "Rocket.Chat stopped"; exit 0
fi

if [ ! -d "$SRC/.git" ]; then
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
[ "$actual" = "$COMMIT" ] || { echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1; }

docker compose -f "$here/compose.yml" up -d
for _ in $(seq 1 60); do
  docker compose -f "$here/compose.yml" exec -T mongo mongosh --quiet --eval 'db.runCommand({ping:1})' >/dev/null 2>&1 && break
  sleep 1
done
docker compose -f "$here/compose.yml" exec -T mongo mongosh --quiet --eval \
  'try { rs.status() } catch (e) { rs.initiate({_id:"rs0",members:[{_id:0,host:"127.0.0.1:27017"}]}) }' >/dev/null

"$here/overlay/apply.sh" "$SRC"
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$SRC/apps/meteor/private/vite-manifest.json" ]; then
  (cd "$SRC" && node .yarn/releases/yarn-4.18.1.cjs install \
    && node .yarn/releases/yarn-4.18.1.cjs turbo run build '--filter=@rocket.chat/meteor^...')
  (cd "$SRC/apps/meteor" && node vite/buildForServer.mjs)
fi

stop
# Local admin, loopback only. No setup wizard, no cloud registration, no statistics, no email.
set -m
(cd "$SRC/apps/meteor" && \
  MONGO_URL="mongodb://127.0.0.1:27130/rocketchat?replicaSet=rs0&directConnection=true" \
  MONGO_OPLOG_URL="mongodb://127.0.0.1:27130/local?replicaSet=rs0&directConnection=true" \
  ROOT_URL="http://localhost:$PORT" BIND_IP=127.0.0.1 \
  ADMIN_USERNAME=kesai.admin ADMIN_PASS=kesai-local-1 ADMIN_EMAIL=admin@harbourline.example ADMIN_NAME="Priya Raman" \
  OVERWRITE_SETTING_Show_Setup_Wizard=completed \
  OVERWRITE_SETTING_Register_Server=false \
  OVERWRITE_SETTING_Statistics_reporting=false \
  OVERWRITE_SETTING_Update_EnableChecker=false \
  OVERWRITE_SETTING_Accounts_TwoFactorAuthentication_Enabled=false \
  OVERWRITE_SETTING_API_Enable_Rate_Limiter=false \
  OVERWRITE_SETTING_Enable_CSP=false \
  OVERWRITE_SETTING_DDP_Rate_Limit_IP_Enabled=false OVERWRITE_SETTING_DDP_Rate_Limit_User_Enabled=false \
  OVERWRITE_SETTING_DDP_Rate_Limit_Connection_Enabled=false \
  OVERWRITE_SETTING_DDP_Rate_Limit_User_By_Method_Enabled=false \
  OVERWRITE_SETTING_DDP_Rate_Limit_Connection_By_Method_Enabled=false \
  OVERWRITE_SETTING_Cloud_Workspace_AirGapped_Restrictions_Remaining_Days=-1 \
  nohup meteor run --port "127.0.0.1:$PORT" --exclude-archs web.browser.legacy,web.cordova \
  < /dev/null > "$STATE/server.log" 2>&1) &
echo $! > "$STATE/server.pid"
set +m
for _ in $(seq 1 600); do
  curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/info" && break
  sleep 2
done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/info" || { tail -30 "$STATE/server.log"; exit 1; }
if [ -f "$here/seed/seed.ts" ]; then (cd "$here/../.." && bun run selfhost/rocketchat/seed/seed.ts); fi
echo "Rocket.Chat $TAG on http://localhost:$PORT"
