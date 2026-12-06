#!/usr/bin/env bash
# Fresh Vite React-TS + Tailwind v4 + shadcn app, then install kits from a registry.
# Runs outside the repo: the proof is that a stranger's app can install the kits.
#
#   tools/kits/proof/create-demo.sh <dir> [registry-origin] [kit ...]
#   tools/kits/proof/create-demo.sh /tmp/demo http://localhost:3421 twenty/command-menu
set -euo pipefail
dir=${1:?usage: create-demo.sh <dir> [origin] [site/part ...]}
origin=${2:-http://localhost:3421}
shift $(( $# > 1 ? 2 : 1 ))
kits=("$@")

rm -rf "$dir"
mkdir -p "$(dirname "$dir")"
cd "$(dirname "$dir")"
bun create vite "$(basename "$dir")" --template react-ts --no-interactive >/dev/null
cd "$dir"
bun install >/dev/null
bun add tailwindcss @tailwindcss/vite >/dev/null
bun add -d @types/node >/dev/null

# shadcn's Vite setup: Tailwind import, the @ alias in both tsconfigs and in Vite.
echo '@import "tailwindcss";' > src/index.css
node -e '
const fs = require("fs");
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/,(\s*[}\]])/g, "$1");
for (const f of ["tsconfig.json", "tsconfig.app.json"]) {
  const j = JSON.parse(strip(fs.readFileSync(f, "utf8")));
  j.compilerOptions = { ...(j.compilerOptions || {}), baseUrl: ".", paths: { "@/*": ["./src/*"] } };
  if (f === "tsconfig.app.json") j.compilerOptions.ignoreDeprecations = "6.0";
  fs.writeFileSync(f, JSON.stringify(j, null, 2));
}'
cat > vite.config.ts <<'TS'
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
TS

npx --yes shadcn@latest init --yes --defaults --base-color neutral >/dev/null 2>&1 || npx --yes shadcn@latest init --yes --defaults
for kit in ${kits[@]+"${kits[@]}"}; do
  npx --yes shadcn@latest add --yes --overwrite "$origin/r/$kit.json"
done
echo "ready: $dir"
