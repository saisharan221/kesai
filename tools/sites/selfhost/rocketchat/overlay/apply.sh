#!/usr/bin/env bash
# Stamp Kesai source tags into the Vite client build (idempotent, local checkout only).
set -euo pipefail
src="${1:?usage: apply.sh <rocket.chat checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$src/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$src/kesai/"
# The repo's `typescript` is the native 7.x without the JS parser API; the tagger gets its own 5.x.
sed -i '' 's#path.join(repoRoot, "package.json")#path.join(repoRoot, "kesai/package.json")#' "$src/kesai/kesai-source-tags.mjs"
if [ ! -d "$src/kesai/node_modules/typescript" ]; then
  (cd "$src/kesai" && echo '{"private":true}' > package.json && npm install --no-audit --no-fund typescript@5.9.3 >/dev/null)
fi
cfg="$src/apps/meteor/vite/vite.config.mts"
if ! grep -q kesaiSourceTags "$cfg"; then
  python3 - "$cfg" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
s = s.replace("import { staticBox } from './staticBox/plugin';", "import { staticBox } from './staticBox/plugin';\nimport { kesaiSourceTags } from '../../../kesai/kesai-source-tags.mjs';", 1)
s = s.replace("\t\tstaticBox(),\n", "\t\tkesaiSourceTags({ repoRoot: monorepoRoot, include: ['apps/meteor/client', 'apps/meteor/app', 'packages/ui-client', 'packages/ui-composer', 'packages/ui-avatar', 'packages/ui-contexts', 'packages/gazzodown', 'packages/ui-emoji-picker'], forwarding: ['@rocket.chat/fuselage'] }),\n\t\tstaticBox(),\n", 1)
assert s.count("kesaiSourceTags") == 2, "vite config changed upstream"
open(p, "w").write(s)
PY
fi
echo "overlay applied to $src"
