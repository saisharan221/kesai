#!/usr/bin/env bash
# One command: Umami from source at the pinned tag, with Kesai source tags, no hosted services,
# on http://localhost:${UMAMI_PORT:-3040}, backed by an `umami` database in the shared kesai-pg
# (no second Postgres). Built and run on the host: no container, so Docker memory stays free.
#
#   tools/sites/selfhost/umami/up.sh            build (if needed), migrate, seed, start
#   tools/sites/selfhost/umami/up.sh --rebuild  force a fresh build
#   tools/sites/selfhost/umami/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('umami.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${UMAMI_SRC:-$HOME/.cache/kesai-sites/umami}"
PORT="${UMAMI_PORT:-3040}"
PNPM=(npx -y pnpm@12.3.4) # package.json pins this exact pnpm in engines
STATE="$here/.state"; mkdir -p "$STATE"

stop() {
  if [ -f "$STATE/umami.pid" ] && kill -0 "$(cat "$STATE/umami.pid")" 2>/dev/null; then
    kill "$(cat "$STATE/umami.pid")"; sleep 1
  fi
  rm -f "$STATE/umami.pid"
}
if [ "${1:-}" = "--down" ]; then stop; echo "Umami stopped"; exit 0; fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
if [ "$actual" != "$COMMIT" ]; then
  echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1
fi

# 2. Its own database in kesai-pg. Upstream's build runs the migrations (check:db), which also
#    create the default admin user.
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='umami'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres umami

# 3. Overlay, then upstream's own build on the host.
"$here/overlay/apply.sh" "$SRC"
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$SRC/.next/BUILD_ID" ] \
  || [ "$(cat "$SRC/.next/.kesai-commit" 2>/dev/null)" != "$COMMIT" ]; then
  # A parent shell's NODE_ENV=development makes Next prerender with development React and fail.
  (cd "$SRC" && "${PNPM[@]}" install --frozen-lockfile \
    && env -u NODE_PATH NODE_ENV=production "${PNPM[@]}" run build)
  echo "$COMMIT" > "$SRC/.next/.kesai-commit"
fi

# 4. Fictional seed (idempotent: only when no Kesai website exists yet).
(cd "$here/../.." && bun run selfhost/umami/seed/seed.ts)

# 5. Serve it on loopback.
stop
# Fully detached (no inherited stdin/stdout), so a caller's pipe is not held open.
(cd "$SRC" && NODE_ENV=production nohup "${PNPM[@]}" exec next start -H 127.0.0.1 -p "$PORT" \
  < /dev/null > "$STATE/umami.log" 2>&1 & echo $! > "$STATE/umami.pid")
for _ in $(seq 1 60); do
  curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/heartbeat" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/heartbeat" || { tail -20 "$STATE/umami.log"; exit 1; }
echo "Umami $TAG on http://localhost:$PORT"
