/**
 * Serve `dist/` locally so `npx shadcn@latest add http://localhost:3421/r/<site>/<part>.json` works.
 * Local testing only; production hosting comes later.
 *
 *   bun run serve            port 3421 (KITS_PORT to change)
 */
import fs from "node:fs";
import path from "node:path";
import { DIST_DIR } from "./build.ts";

const port = Number(process.env.KITS_PORT ?? 3421);
const root = path.resolve(DIST_DIR);

export function resolveDistPath(pathname: string, base = root): string | null {
  const file = path.resolve(base, `.${decodeURIComponent(pathname)}`);
  if (file !== base && !file.startsWith(`${base}${path.sep}`)) return null;
  return file;
}

if (import.meta.main) {
  Bun.serve({
    port,
    hostname: "127.0.0.1",
    fetch(req) {
      const { pathname } = new URL(req.url);
      const file = resolveDistPath(pathname);
      const headers = { "access-control-allow-origin": "*", "cache-control": "no-store" };
      if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        return new Response("Not found", { status: 404, headers });
      }
      return new Response(Bun.file(file), { headers });
    },
  });
  console.log(`kits registry on http://localhost:${port}/r/registry.json`);
}
