#!/usr/bin/env bash
# One command: Excalidraw from source at the pinned tag, with Kesai source tags, no hosted
# services, on http://localhost:${EXCALIDRAW_PORT:-3030}. The seed (a fictional scene of
# neutral shapes) is written into the browser by session.ts, not here: there is no server data.
#
#   tools/sites/selfhost/excalidraw/up.sh            build (if needed) and start
#   tools/sites/selfhost/excalidraw/up.sh --rebuild  force a fresh build
#   tools/sites/selfhost/excalidraw/up.sh --down     stop
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('excalidraw.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${EXCALIDRAW_SRC:-$HOME/.cache/kesai-sites/excalidraw}"
export EXCALIDRAW_BUILD="$SRC/excalidraw-app/build"

if [ "${1:-}" = "--down" ]; then docker compose down; exit 0; fi

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
if [ "$actual" != "$COMMIT" ]; then
  echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1
fi

# 2. Local-only overlay, then upstream's own Docker build command (build:app:docker) on the host:
#    a Vite build needs no database, and building outside Docker leaves its memory to Twenty.
"$here/overlay/apply.sh" "$SRC"
if [ "${1:-}" = "--rebuild" ] || [ ! -f "$EXCALIDRAW_BUILD/index.html" ] \
  || [ "$(cat "$EXCALIDRAW_BUILD/.kesai-commit" 2>/dev/null)" != "$COMMIT" ]; then
  (cd "$SRC" && yarn install --frozen-lockfile --network-timeout 600000)
  (cd "$SRC/excalidraw-app" && NODE_ENV=production yarn build:app:docker)
  echo "$COMMIT" > "$EXCALIDRAW_BUILD/.kesai-commit"
fi

# 3. Serve it (plain `docker compose …` needs the build path too).
echo "EXCALIDRAW_BUILD=$EXCALIDRAW_BUILD" > .env
docker compose up -d --wait
echo "Excalidraw $TAG on http://localhost:${EXCALIDRAW_PORT:-3030}"
