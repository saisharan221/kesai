#!/usr/bin/env bash
# The editor loads its datasource logos from Appsmith's public CDN, which a loopback-only capture
# blocks. Copy the few it uses next to the build and point the build and the plugins at the copies.
set -euo pipefail
build="${1:?usage: assets.sh <client build dir>}"
mkdir -p "$build/kesai-assets"
for f in logo/postgresql.svg RestAPI.png logo/graphql.svg appsmith-logo.svg appsmith-logo-no-margin.png; do
  mkdir -p "$build/kesai-assets/$(dirname "$f")"
  [ -s "$build/kesai-assets/$f" ] || curl -sfL -o "$build/kesai-assets/$f" "https://assets.appsmith.com/$f" || echo "assets: $f not found"
done
grep -rl "https://assets.appsmith.com" "$build/static/js" | while read -r f; do
  sed -i '' 's#https://assets\.appsmith\.com#/kesai-assets#g' "$f"
  rm -f "$f.gz" "$f.br"
done
docker exec kesai-appsmith-appsmith-1 bash -c 'set -a; . /appsmith-stacks/configuration/docker.env; mongosh --quiet "$APPSMITH_DB_URL" --eval "
  db.plugin.find().forEach(p => { if (p.iconLocation) db.plugin.updateOne({ _id: p._id }, { \$set: { iconLocation: p.iconLocation.replace(\"https://assets.appsmith.com\", \"/kesai-assets\") } }) });
  db.tenant.updateMany({}, { \$set: { \"organizationConfiguration.brandLogoUrl\": \"/kesai-assets/appsmith-logo-no-margin.png\" } });
  db.organization.updateMany({}, { \$set: { \"organizationConfiguration.brandLogoUrl\": \"/kesai-assets/appsmith-logo-no-margin.png\" } });
"' >/dev/null
