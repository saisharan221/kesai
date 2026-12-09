#!/usr/bin/env bash
# The proof, end to end: build the kits, serve them on :3421, create a fresh Vite + Tailwind +
# shadcn app outside the repo, install every kit from the registry URL, add the demo pages,
# type-check and build it, then serve it at http://localhost:3421/demo/ (KITS_PORT to change).
#
#   tools/kits/proof/build-proof.sh <dir>
set -euo pipefail
dir=${1:?usage: build-proof.sh <dir>}
kits_dir=$(cd "$(dirname "$0")/.." && pwd)
origin=http://localhost:${KITS_PORT:-3421}

(cd "$kits_dir" && bun run build-kits)
if ! curl -sf "$origin/r/registry.json" >/dev/null; then
  (cd "$kits_dir" && nohup bun run serve >/dev/null 2>&1 &)
  sleep 1
fi
kits=()
for d in "$kits_dir"/items/*/*/; do d=${d%/}; kits+=("${d#"$kits_dir/items/"}"); done
"$kits_dir/proof/create-demo.sh" "$dir" "$origin" "${kits[@]}"
# Every installed file still carries its notice and credit (shadcn drops a leading comment).
(cd "$kits_dir" && bun proof/check-notices.ts "$dir")

cd "$dir"
cp "$kits_dir/proof/app/App.tsx" "$kits_dir/proof/app/states.ts" \
  "$kits_dir/proof/app/frame.ts" src/
rm -rf src/demos && cp -R "$kits_dir/proof/app/demos" src/demos
rm -f src/App.css
perl -0pi -e 's/defineConfig\(\{/defineConfig({\n  base: "\/demo\/",/' vite.config.ts
perl -pi -e "s|<title>.*</title>|<title>Kesai kit demo</title>|" index.html
npx tsc -b
npx vite build
echo "proof app built: $dir/dist"
echo "serve:  (cd $kits_dir && bun run serve --demo $dir/dist)   → $origin/demo/?part=<site>/<part>"
