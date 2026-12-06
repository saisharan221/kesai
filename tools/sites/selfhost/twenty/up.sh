#!/usr/bin/env bash
# One command: Twenty from source at the pinned tag, with Kesai source tags, seeded with
# fictional data, on http://localhost:${TWENTY_PORT:-3020}.
#
#   tools/sites/selfhost/twenty/up.sh            build (if needed), start, seed
#   tools/sites/selfhost/twenty/up.sh --rebuild  force a fresh image build
#   tools/sites/selfhost/twenty/up.sh --down     stop (keeps data); --reset also drops volumes
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
lock() { python3 -c "import json,sys;print(json.load(open('twenty.lock.json'))[sys.argv[1]])" "$1"; }
REPO="$(lock repo)"; TAG="$(lock tag)"; COMMIT="$(lock commit)"
SRC="${TWENTY_SRC:-$HOME/.cache/kesai-sites/twenty}"
export TWENTY_IMAGE="kesai/twenty-selfhost:${COMMIT:0:12}"

case "${1:-}" in
  --down) docker compose down; exit 0 ;;
  --reset) docker compose down -v; exit 0 ;;
esac

# 1. Source at the pinned commit, verified.
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone --depth 1 --branch "$TAG" "$REPO.git" "$SRC"
fi
actual="$(git -C "$SRC" rev-parse HEAD)"
if [ "$actual" != "$COMMIT" ]; then
  echo "up.sh: $SRC is at $actual, expected $COMMIT ($TAG)" >&2; exit 1
fi

# 2. Local-only source-tag overlay, then the upstream Dockerfile's `twenty` target, unchanged.
"$here/overlay/apply.sh" "$SRC"
if [ "${1:-}" = "--rebuild" ] || ! docker image inspect "$TWENTY_IMAGE" >/dev/null 2>&1; then
  mem=$(docker info --format '{{.MemTotal}}')
  if [ "$mem" -lt $((11 * 1024 * 1024 * 1024)) ]; then
    echo "up.sh: warning: Docker has $((mem / 1024 / 1024)) MiB; Twenty's frontend build asks for" \
      "8 GiB of Node heap. If it is killed (exit 137), raise Docker Desktop memory to 12–14 GB." >&2
  fi
  # Server stages first, then the frontend: running both at once starves lingui's workers.
  for target in twenty-server twenty; do
    docker build --target "$target" -f "$SRC/packages/twenty-docker/twenty/Dockerfile" \
      --build-arg APP_VERSION="${TAG#twenty/v}" \
      --label "dev.kesai.twenty.commit=$COMMIT" --label "dev.kesai.twenty.tag=$TAG" \
      -t "kesai/$target-selfhost:${COMMIT:0:12}" "$SRC"
  done
  docker tag "kesai/twenty-selfhost:${COMMIT:0:12}" "$TWENTY_IMAGE"
fi

# 3. Local secrets, generated once, never committed.
if [ ! -f .env ]; then
  {
    echo "PG_PASSWORD=$(openssl rand -hex 24)"
    echo "ENCRYPTION_KEY=$(openssl rand -base64 32)"
    echo "APP_SECRET=$(openssl rand -base64 32)"
    echo "TWENTY_PORT=3020"
  } > .env
fi
# Plain `docker compose …` (logs, exec, down) needs to know the image too.
grep -v '^TWENTY_IMAGE=' .env > .env.tmp || true
echo "TWENTY_IMAGE=$TWENTY_IMAGE" >> .env.tmp && mv .env.tmp .env
docker compose up -d --wait

# 4. Fictional seed data (idempotent).
cd "$here/../../" && bun run selfhost/twenty/seed/seed.ts
