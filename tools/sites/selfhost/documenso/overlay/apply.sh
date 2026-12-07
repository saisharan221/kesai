#!/usr/bin/env bash
# Put the Kesai overlay on a Documenso checkout (idempotent). Local builds only: these files are
# never committed to the checkout and never pushed anywhere.
#   - apps/remix/vite.config.ts wraps upstream's (renamed vite.upstream.config.ts) with source tags
#   - packages/email/mailer.ts gets a `kesai-console` transport (nodemailer's JSON transport:
#     the message is built and dropped, nothing is sent)
#   - .env: the local database, port 3070, every hosted service off
#   - packages/prisma/kesai-seed.ts: the fictional seed (run by up.sh)
set -euo pipefail
src="${1:?usage: apply.sh <documenso checkout>}"
here="$(cd "$(dirname "$0")" && pwd)"
app="$src/apps/remix"
if [ ! -f "$app/vite.upstream.config.ts" ]; then
  git -C "$src" diff --quiet -- apps/remix/vite.config.ts \
    || { echo "apply.sh: apps/remix/vite.config.ts has local edits; refusing" >&2; exit 1; }
  mv "$app/vite.config.ts" "$app/vite.upstream.config.ts"
fi
cp "$here/vite.config.ts" "$app/vite.config.ts"
cp "$here/../../shared/kesai-source-tags.mjs" "$app/kesai-source-tags.mjs"
mailer="$src/packages/email/mailer.ts"
if ! grep -q "kesai-console" "$mailer"; then
  python3 - "$mailer" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
anchor = "  if (transport === 'mailchannels') {"
assert anchor in s, "mailer.ts: anchor not found"
s = s.replace(anchor, "  // Kesai overlay: build the message, send nothing.\n  if ((transport as string) === 'kesai-console') {\n    return createTransport({ jsonTransport: true });\n  }\n\n" + anchor, 1)
open(p, "w").write(s)
PY
fi
cp "$here/env.local" "$src/.env"
cp "$here/kesai-seed.ts" "$src/packages/prisma/kesai-seed.ts"
echo "overlay applied to $src"
