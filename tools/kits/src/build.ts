/**
 * Build every kit in `items/` into a shadcn registry item and a kit record.
 *
 *   dist/r/<site>/<part>.json   registry item: `npx shadcn@latest add <origin>/r/<site>/<part>.json`
 *   dist/r/registry.json        index of every item
 *   out/<site>.json             kit records per part (`<screen>/<part>` → kit), merged by the sites build
 *
 *   bun run build-kits                         origin http://localhost:3421
 *   KITS_ORIGIN=https://… bun run build-kits   another origin (the records carry absolute URLs)
 *   bun run build-kits --check                 fail if out/ is not what the build would write
 */
import fs from "node:fs";
import path from "node:path";
import { ITEMS_DIR, type KitManifest, type LoadedKit, loadKits } from "./manifest.ts";

export const DEFAULT_ORIGIN = "http://localhost:3421";
const ROOT = path.resolve(import.meta.dir, "..");
export const DIST_DIR = path.join(ROOT, "dist");
export const OUT_DIR = path.join(ROOT, "out");

/** The kit fields of a part, as the sites contract (`kit` in `@cc/core/sites`) defines them. */
export interface KitRecord {
  kind: KitManifest["kind"];
  licence: string;
  basis?: { library: string; item: string };
  registryUrl: string;
  installCmd: string;
  files: string[];
  fixes: { check: string; note: string }[];
  credit: string;
  cleanRoom?: { specPath: string; builderSawSource: false };
}

export interface SiteKits {
  site: string;
  /** Keyed by `<screen>/<part>`, like `site.hero`. */
  parts: Record<string, KitRecord>;
}

const INSTALL_DIR: Record<KitManifest["files"][number]["type"], string> = {
  "registry:component": "components",
  "registry:ui": "components/ui",
  "registry:lib": "lib",
  "registry:hook": "hooks",
};

export const itemName = (m: KitManifest) => `${m.site}-${m.part}`;
export const registryUrl = (m: KitManifest, origin = DEFAULT_ORIGIN) =>
  `${origin.replace(/\/$/, "")}/r/${m.site}/${m.part}.json`;

/** Problems that make a kit unfit to publish, beyond the manifest schema. */
export function lintKit(kit: LoadedKit): string[] {
  const m = kit.manifest;
  const problems: string[] = [];
  for (const [file, content] of kit.contents) {
    const head = content.slice(0, 1500);
    if (m.kind === "extracted" && !/Copyright \(c\)/i.test(head)) {
      problems.push(`${file}: an extracted file keeps the original copyright notice at the top`);
    }
    if (!head.includes(m.credit)) problems.push(`${file}: the header must carry the credit line`);
    if (!head.includes(`SPDX-License-Identifier: ${m.licence}`)) {
      problems.push(`${file}: the header must say SPDX-License-Identifier: ${m.licence}`);
    }
    // Imports resolve in the user's app: shadcn aliases, the kit's own files, or declared deps.
    for (const [, spec] of content.matchAll(/from\s+["']([^"']+)["']/g)) {
      if (!spec || spec.startsWith("@/") || spec.startsWith("./")) continue;
      const pkg = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
      if (pkg === "react" || pkg === "react-dom") continue;
      if (!m.dependencies.some((d) => d.replace(/@[^@/]*$/, "") === pkg || d === pkg)) {
        problems.push(`${file}: imports ${spec} but ${pkg} is not in dependencies`);
      }
    }
    for (const [, rel] of content.matchAll(/from\s+["']\.\/([^"']+)["']/g)) {
      if (!m.files.some((f) => path.basename(f.path).replace(/\.tsx?$/, "") === rel)) {
        problems.push(`${file}: imports ./${rel}, which the kit does not ship`);
      }
    }
  }
  return problems;
}

/** The shadcn registry item (https://ui.shadcn.com/schema/registry-item.json). */
export function registryItem(kit: LoadedKit) {
  const m = kit.manifest;
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: itemName(m),
    type: "registry:block",
    title: m.title,
    description: m.description,
    author: "Kesai Teardowns",
    dependencies: m.dependencies,
    registryDependencies: m.registryDependencies,
    files: m.files.map((f) => ({
      path: `registry/kesai/${itemName(m)}/${f.path}`,
      type: f.type,
      content: kit.contents.get(f.path) ?? "",
    })),
    ...(m.cssVars ? { cssVars: m.cssVars } : {}),
    meta: {
      kesai: {
        site: m.site,
        part: `${m.screen}/${m.part}`,
        kind: m.kind,
        licence: m.licence,
        credit: m.credit,
        ...(m.basis ? { basis: m.basis } : {}),
        fixes: m.fixes,
      },
    },
  };
}

export function kitRecord(m: KitManifest, origin = DEFAULT_ORIGIN): KitRecord {
  const url = registryUrl(m, origin);
  return {
    kind: m.kind,
    licence: m.licence,
    ...(m.basis ? { basis: m.basis } : {}),
    registryUrl: url,
    installCmd: `npx shadcn@latest add ${url}`,
    files: m.files.map((f) => `${INSTALL_DIR[f.type]}/${path.basename(f.path)}`),
    fixes: m.fixes,
    credit: m.credit,
    ...(m.cleanRoom ? { cleanRoom: m.cleanRoom } : {}),
  };
}

export function siteKits(kits: readonly LoadedKit[], origin = DEFAULT_ORIGIN): SiteKits[] {
  const bySite = new Map<string, SiteKits>();
  for (const { manifest: m } of kits) {
    const entry = bySite.get(m.site) ?? { site: m.site, parts: {} };
    entry.parts[`${m.screen}/${m.part}`] = kitRecord(m, origin);
    bySite.set(m.site, entry);
  }
  return [...bySite.values()];
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function build(origin = DEFAULT_ORIGIN, { check = false } = {}): number {
  const kits = loadKits(ITEMS_DIR);
  let problems = 0;
  for (const kit of kits) {
    for (const p of lintKit(kit)) {
      problems++;
      console.error(`${kit.manifest.site}/${kit.manifest.part}: ${p}`);
    }
  }
  if (problems) return problems;

  const records = siteKits(kits, origin);
  if (check) {
    for (const r of records) {
      const file = path.join(OUT_DIR, `${r.site}.json`);
      if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== json(r)) {
        problems++;
        console.error(`out/${r.site}.json is stale (run \`bun run build-kits\`)`);
      }
    }
    return problems;
  }

  fs.rmSync(path.join(DIST_DIR, "r"), { recursive: true, force: true });
  const index = [];
  for (const kit of kits) {
    const m = kit.manifest;
    const file = path.join(DIST_DIR, "r", m.site, `${m.part}.json`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const item = registryItem(kit);
    fs.writeFileSync(file, json(item));
    index.push({
      name: item.name,
      type: item.type,
      title: item.title,
      url: registryUrl(m, origin),
    });
    console.log(`dist/r/${m.site}/${m.part}.json`);
  }
  fs.writeFileSync(
    path.join(DIST_DIR, "r", "registry.json"),
    json({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "kesai", items: index }),
  );
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const r of records) {
    fs.writeFileSync(path.join(OUT_DIR, `${r.site}.json`), json(r));
    console.log(`out/${r.site}.json`);
  }
  return 0;
}

if (import.meta.main) {
  const origin = process.env.KITS_ORIGIN ?? DEFAULT_ORIGIN;
  const problems = build(origin, { check: process.argv.includes("--check") });
  if (problems) process.exit(1);
}
