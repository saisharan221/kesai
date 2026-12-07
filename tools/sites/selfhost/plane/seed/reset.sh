#!/usr/bin/env bash
# Drop the local `plane` database in kesai-pg and seed it again from scratch (fictional data).
# Stops the host services first; run ../up.sh afterwards.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
"$here/../up.sh" --down >/dev/null 2>&1 || true
docker compose -f "$here/../compose.yml" up -d >/dev/null
docker exec kesai-pg dropdb -U postgres --if-exists --force plane
docker exec kesai-pg createdb -U postgres plane
docker exec kesai-plane-redis-1 valkey-cli FLUSHALL >/dev/null
echo "plane database reset; run up.sh"
