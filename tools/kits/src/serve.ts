/**
 * Serve `dist/` locally so `npx shadcn@latest add http://localhost:3421/r/<site>/<part>.json` works,
 * and optionally a built proof app under `/demo/`. Local testing only: the site serves approved kits
 * itself (apps/web/scripts/parts.ts).
 *
 *   bun run serve                         registry on port 3421 (KITS_PORT to change)
 *   bun run serve --demo <app>/dist       also the proof app at /demo/?part=<site>/<part>
 */
import fs from "node:fs";
import path from "node:path";
import { DIST_DIR } from "./build.ts";

const port = Number(process.env.KITS_PORT ?? 3421);

/** The file a URL path maps to under `base`, or null when it would escape it. */
export function resolveDistPath(pathname: string, base: string): string | null {
  const root = path.resolve(base);
  const file = path.resolve(root, `.${decodeURIComponent(pathname)}`);
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) return null;
  return file;
}

const isFile = (file: string | null): file is string =>
  !!file && fs.existsSync(file) && fs.statSync(file).isFile();

if (import.meta.main) {
  const demoFlag = process.argv.indexOf("--demo");
  const demoDir = demoFlag > -1 ? path.resolve(process.argv[demoFlag + 1] ?? "") : null;
  const headers = { "access-control-allow-origin": "*", "cache-control": "no-store" };

  Bun.serve({
    port,
    hostname: "127.0.0.1",
    fetch(req) {
      const { pathname } = new URL(req.url);
      if (demoDir && (pathname === "/demo" || pathname.startsWith("/demo/"))) {
        const file = resolveDistPath(pathname.slice("/demo".length) || "/", demoDir);
        const target = isFile(file) ? file : path.join(demoDir, "index.html");
        return new Response(Bun.file(target), { headers });
      }
      const file = resolveDistPath(pathname, DIST_DIR);
      if (!isFile(file)) return new Response("Not found", { status: 404, headers });
      return new Response(Bun.file(file), { headers });
    },
  });
  console.log(`kits registry on http://localhost:${port}/r/registry.json`);
  if (demoDir) console.log(`proof app on http://localhost:${port}/demo/`);
}
