#!/usr/bin/env bash
# One command: Appsmith at the pinned tag on http://localhost:3120. The client is built from source
# on the host with Kesai source tags; the Java server, MongoDB and Redis are the official image of
# the same tag (compose project kesai-appsmith). Datasource data lives in kesai-pg/appsmith_data.
#
#   tools/sites/selfhost/appsmith/up.sh          build (if needed), start, seed
#   tools/sites/selfhost/appsmith/up.sh --down   stop and remove
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('appsmith.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${APPSMITH_SRC:-$HOME/.cache/kesai-sites/appsmith/src}"
export APPSMITH_BUILD="$SRC/app/client/build"
if [ "${1:-}" = "--down" ]; then
  docker compose -f compose.yml down -v
  docker exec kesai-pg dropdb -U postgres --if-exists --force appsmith_data
  echo "Appsmith stopped"; exit 0
fi

[ -d "$SRC/.git" ] || git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
actual="$(git -C "$SRC" rev-parse HEAD)"
[ "$actual" = "$COMMIT" ] || { echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1; }

# Client from source. Yarn 3 and Node 24 as upstream pins them.
"$here/overlay/apply.sh" "$SRC"
if [ ! -f "$APPSMITH_BUILD/index.html" ]; then
  (cd "$SRC/app/client" && export HUSKY=0 CYPRESS_INSTALL_BINARY=0 PUPPETEER_SKIP_DOWNLOAD=1 \
    && npx -y -p node@24 -p corepack corepack yarn install --immutable \
    && GENERATE_SOURCEMAP=false npx -y -p node@24 -c ./build.sh)
fi

docker exec kesai-pg psql -U postgres -tAc "select 1 from pg_database where datname='appsmith_data'" | grep -q 1 \
  || { docker exec kesai-pg createdb -U postgres appsmith_data
       docker exec -i kesai-pg psql -q -v ON_ERROR_STOP=1 -U postgres -d appsmith_data < seed/data.sql; }
docker compose -f compose.yml up -d
for _ in $(seq 1 120); do
  curl -sf -m 5 -o /dev/null http://127.0.0.1:3120/api/v1/health && break
  sleep 3
done
(cd "$here/../.." && bun run selfhost/appsmith/seed/seed.ts)
"$here/overlay/assets.sh" "$APPSMITH_BUILD"
docker compose -f compose.yml restart
echo "Appsmith $TAG on http://localhost:3120"
