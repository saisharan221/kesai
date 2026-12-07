#!/usr/bin/env bash
# Docmost from source at the pinned tag, with Kesai source tags, on http://localhost:3140: app on
# the host, `docmost` database in the shared kesai-pg, Redis in compose project kesai-docmost.
#
#   tools/sites/selfhost/docmost/up.sh            build (if needed), migrate, start, seed
#   tools/sites/selfhost/docmost/up.sh --rebuild  force a fresh build
#   tools/sites/selfhost/docmost/up.sh --down     stop the app and Redis
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('docmost.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${DOCMOST_SRC:-$HOME/.cache/kesai-sites/docmost/src}"
PNPM=(npx -y pnpm@12.21.0)
STATE="$here/.state"; mkdir -p "$STATE"

stop() {
  if [ -f "$STATE/docmost.pid" ] && kill -0 "$(cat "$STATE/docmost.pid")" 2>/dev/null; then
    pid="$(cat "$STATE/docmost.pid")"; kill "$pid"; sleep 2; kill -9 "$pid" 2>/dev/null || true
  fi
  rm -f "$STATE/docmost.pid"
}
if [ "${1:-}" = "--down" ]; then
  stop; docker compose -p kesai-docmost -f compose.yml down; echo "Docmost stopped"; exit 0
fi

if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
[ "$actual" = "$COMMIT" ] || { echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1; }

docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='docmost'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres docmost
docker compose -p kesai-docmost -f compose.yml up -d

"$here/overlay/apply.sh" "$SRC"
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$SRC/apps/server/dist/main.js" ] \
  || [ "$(cat "$STATE/built" 2>/dev/null)" != "$COMMIT" ]; then
  (cd "$SRC" && env -u NODE_PATH "${PNPM[@]}" install --frozen-lockfile \
    && env -u NODE_PATH NODE_ENV=production "${PNPM[@]}" run build)
  echo "$COMMIT" > "$STATE/built"
fi

stop
# The server runs its own migrations on start in production.
# Export the env file: a parent shell's PORT would otherwise win over .env.
(set -a; . "$here/overlay/env.local"; set +a; cd "$SRC/apps/server" || exit 1; NODE_ENV=production nohup node dist/main \
  < /dev/null > "$STATE/docmost.log" 2>&1 & echo $! > "$STATE/docmost.pid")
for _ in $(seq 1 60); do
  curl -sf -o /dev/null "http://127.0.0.1:3140/api/health" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:3140/api/health" || { tail -30 "$STATE/docmost.log"; exit 1; }
(cd "$here/../.." && bun run selfhost/docmost/seed/seed.ts)
echo "Docmost $TAG on http://localhost:3140"
