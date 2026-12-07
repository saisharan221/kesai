#!/usr/bin/env bash
# One command: Documenso from source at the pinned tag, with Kesai source tags, no hosted services
# and no mail sent, on http://localhost:${DOCUMENSO_PORT:-3070} (loopback only), backed by a
# `documenso` database in the shared kesai-pg. Built and run on the host: no container.
#
#   tools/sites/selfhost/documenso/up.sh            build (if needed), migrate, seed, start
#   tools/sites/selfhost/documenso/up.sh --rebuild  force a fresh build
#   tools/sites/selfhost/documenso/up.sh --seed     re-seed only (the server keeps running)
#   tools/sites/selfhost/documenso/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('documenso.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${DOCUMENSO_SRC:-$HOME/.cache/kesai-sites/documenso}"
PORT="${DOCUMENSO_PORT:-3070}"
STATE="$here/.state"; mkdir -p "$STATE"
# Node 24 (the engines field says >=24; Node 26 breaks its prisma zod generator's fs.rm call).
for n in /opt/homebrew/opt/node@24/bin /usr/local/opt/node@24/bin; do
  [ -x "$n/node" ] && export PATH="$n:$PATH" && break
done
case "$(node -v)" in v24.*) ;; *) echo "up.sh: needs Node 24 (brew install node@24), got $(node -v)" >&2; exit 1;; esac

stop() {
  if [ -f "$STATE/documenso.pid" ] && kill -0 "$(cat "$STATE/documenso.pid")" 2>/dev/null; then
    kill "$(cat "$STATE/documenso.pid")"; sleep 1
  fi
  rm -f "$STATE/documenso.pid"
  # npx's child keeps the port: stop whatever Documenso server still listens on it.
  for pid in $(lsof -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null); do
    ps -o command= -p "$pid" | grep -q "build/server/main.js" && kill "$pid"
  done
  sleep 1
}
seed() {
  (cd "$SRC/packages/prisma" && npx dotenv -e ../../.env -- npx tsx kesai-seed.ts)
}
if [ "${1:-}" = "--down" ]; then stop; echo "Documenso stopped"; exit 0; fi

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
docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='documenso'" | grep -q 1 \
  || docker exec kesai-pg createdb -U postgres documenso

# 3. Overlay (source tags, console mailer, local .env, seed).
"$here/overlay/apply.sh" "$SRC"
if [ "${1:-}" = "--seed" ]; then seed; exit 0; fi

# 4. Upstream's build steps (apps/remix/.bin/build.sh) minus its typecheck, which does not cover
#    the overlay's plain-JS plugin. The server binds loopback only.
build="$SRC/apps/remix/build"
# The build is reused while the commit and the overlay are unchanged.
stamp="$COMMIT $(cat "$here"/overlay/* | shasum | cut -c1-12)"
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$build/server/main.js" ] \
  || [ "$(cat "$build/.kesai-commit" 2>/dev/null)" != "$stamp" ]; then
  [ -d "$SRC/node_modules" ] || (cd "$SRC" && npm ci --no-audit --no-fund)
  (cd "$SRC" && npm run prisma:generate && npm run translate)
  (cd "$SRC/apps/remix" \
    && env -u NODE_PATH NODE_ENV=production NODE_OPTIONS=--max-old-space-size=6144 npx react-router build \
    && env -u NODE_PATH NODE_ENV=production npx rollup -c rollup.config.mjs \
    && cp server/main.js build/server/main.js \
    && cp -r ../../packages/lib/translations build/server/hono/packages/lib/translations)
  sed -i.bak "s/serve({ fetch: handler.fetch, port });/serve({ fetch: handler.fetch, port, hostname: '127.0.0.1' });/" \
    "$build/server/main.js"
  rm -f "$build/server/main.js.bak"
  grep -q "hostname: '127.0.0.1'" "$build/server/main.js" \
    || { echo "up.sh: could not bind the server to loopback" >&2; exit 1; }
  echo "$stamp" > "$build/.kesai-commit"
fi

# 5. Migrations, then the fictional seed (replaces its own documents on every run).
(cd "$SRC" && npm run prisma:migrate-deploy)
seed

# 6. Serve it on loopback.
stop
(cd "$SRC/apps/remix" && NODE_ENV=production nohup npx dotenv -e ../../.env -- node build/server/main.js \
  < /dev/null > "$STATE/documenso.log" 2>&1 & echo $! > "$STATE/documenso.pid")
for _ in $(seq 1 90); do
  curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/health" && break
  sleep 1
done
curl -sf -o /dev/null "http://127.0.0.1:$PORT/api/health" || { tail -30 "$STATE/documenso.log"; exit 1; }
echo "Documenso $TAG on http://localhost:$PORT"
