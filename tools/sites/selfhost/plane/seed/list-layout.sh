#!/usr/bin/env bash
# Put every seeded person's Orbit Mobile view back on the list layout grouped by state. Plane
# keeps the last layout picked on the server, and the board and table captures pick theirs.
set -euo pipefail
docker exec kesai-pg psql -U postgres -d plane -qtAc \
  "update project_user_properties set display_filters = display_filters || '{\"group_by\":\"state\",\"layout\":\"list\"}'::jsonb"
