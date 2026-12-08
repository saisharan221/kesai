#!/usr/bin/env bash
# Kesai source tags for the client build: copies the loader and adds one pre-loader to webpack.
set -euo pipefail
src="$1"; here="$(cd "$(dirname "$0")" && pwd)"
client="$src/app/client"
mkdir -p "$client/kesai"
cp "$here/../../shared/kesai-source-tags.mjs" "$here/../../shared/kesai-source-tags-loader.cjs" "$client/kesai/"
python3 - "$client/config/webpack.config.js" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
if "kesai-source-tags" not in s:
    rule = '''      rules: [
        {
          enforce: "pre",
          test: /\\.[jt]sx$/,
          exclude: /node_modules/,
          loader: require.resolve("../kesai/kesai-source-tags-loader.cjs"),
          options: {
            repoRoot: require("path").resolve(__dirname, "../../.."),
            include: ["app/client/src", "app/client/packages"],
            forwarding: ["@appsmith/ads"],
          },
        },
'''
    s = s.replace("      strictExportPresence: true,\n      rules: [\n", "      strictExportPresence: true,\n" + rule, 1)
    assert "kesai-source-tags" in s
    open(p, "w").write(s)
PY
