/**
 * Build every kit in `items/` into a shadcn registry item and a kit record.
 *
 *   dist/r/<site>/<part>.json   registry item: `npx shadcn@latest add <origin>/r/<site>/<part>.json`
 *   dist/r/registry.json        index of every item
 *   records/<site>/<part>.json  the part's kit record (`partKitSchema`), merged by the sites build
 *
 * The records carry the address people install from, which is the site itself: apps/web writes the
 * approved items to /r on every build (apps/web/scripts/parts.ts). To try an install from this
 * machine, run `bun run serve` and add http://localhost:3421/r/<site>/<part>.json.
 *
 *   bun run build-kits                         origin https://kesai.dev
 *   KITS_ORIGIN=https://… bun run build-kits   another host (don't commit those records)
 *   bun run build-kits --check                 fail if records/ is not what the build would write
 */
import fs from "node:fs";
import path from "node:path";
import { kitHashFromDir } from "@cc/core/kit-hash";
import { type PartKit, partKitSchema } from "@cc/core/sites";
import { ITEMS_DIR, type KitManifest, type LoadedKit, loadKits } from "./manifest.ts";
import { provenanceProblems } from "./provenance.ts";

export const DEFAULT_ORIGIN = "https://kesai.dev";
const ROOT = path.resolve(import.meta.dir, "..");
export const DIST_DIR = path.join(ROOT, "dist");
export const RECORDS_DIR = path.join(ROOT, "records");

const INSTALL_DIR: Record<KitManifest["files"][number]["type"], string> = {
  "registry:component": "components",
  "registry:ui": "components/ui",
  "registry:lib": "lib",
  "registry:hook": "hooks",
  "registry:file": "",
};

export const itemName = (m: KitManifest) => `${m.site}-${m.part}`;
/** The item's path on any registry host: `r/<site>/<part>.json`. */
export const registryPath = (m: KitManifest) => `r/${m.site}/${m.part}.json`;
export const registryUrl = (m: KitManifest, origin = DEFAULT_ORIGIN) =>
  `${origin.replace(/\/$/, "")}/${registryPath(m)}`;

/** An origin the records may carry: https, or http on localhost for development. */
export function checkOrigin(origin: string): string | null {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return `KITS_ORIGIN ${origin} is not a URL`;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    return `KITS_ORIGIN ${origin}: use https (http only on localhost)`;
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    return `KITS_ORIGIN ${origin}: give the origin only (items live under /r/)`;
  }
  return null;
}

/** Module specifiers of import/export statements (not `from` inside strings or templates). */
const IMPORT_RE = /^\s*(?:import|export)\b[^"'`;]*?\bfrom\s+["']([^"']+)["']/gm;

/**
 * `shadcn add` drops the comment block that opens a component, lib, hook or ui file (it rewrites
 * the first statement and loses its leading comments), so the notice there never reaches the
 * user's app. Those files carry it after their first directive or import instead; `registry:file`
 * files are copied as they are.
 */
const STARTS_WITH_COMMENT = /^\s*(?:\/\/|\/\*)/;

/** Problems that make a kit unfit to publish, beyond the manifest schema. */
export function lintKit(kit: LoadedKit): string[] {
  const m = kit.manifest;
  const problems: string[] = [];
  for (const [file, content] of kit.contents) {
    const type = m.files.find((f) => f.path === file)?.type;
    if (type !== "registry:file" && STARTS_WITH_COMMENT.test(content)) {
      problems.push(
        `${file}: starts with a comment, which shadcn drops on install; put the notice after the first directive or import`,
      );
    }
    const head = content.slice(0, 3000);
    if (m.kind === "extracted" && !/Copyright \(c\)/i.test(head)) {
      problems.push(`${file}: an extracted file keeps the original copyright notice at the top`);
    }
    if (!head.includes(m.credit)) problems.push(`${file}: the header must carry the credit line`);
    if (!head.includes(`SPDX-License-Identifier: ${m.licence}`)) {
      problems.push(`${file}: the header must say SPDX-License-Identifier: ${m.licence}`);
    }
    // Imports resolve in the user's app: shadcn aliases, the kit's own files, or declared deps.
    for (const [, spec] of content.matchAll(IMPORT_RE)) {
      if (!spec || spec.startsWith("@/") || spec.startsWith("./")) continue;
      const pkg = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
      if (pkg === "react" || pkg === "react-dom") continue;
      const declared = [...m.dependencies, ...m.devDependencies];
      if (!declared.some((d) => d.replace(/@[^@/]*$/, "") === pkg || d === pkg)) {
        problems.push(`${file}: imports ${spec} but ${pkg} is not in dependencies`);
      }
    }
    for (const [, spec] of content.matchAll(IMPORT_RE)) {
      if (!spec?.startsWith("./")) continue;
      const rel = spec.slice(2);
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
    ...(m.devDependencies.length ? { devDependencies: m.devDependencies } : {}),
    registryDependencies: m.registryDependencies,
    files: m.files.map((f) => ({
      path: `registry/kesai/${itemName(m)}/${f.path}`,
      ...(f.target ? { target: f.target } : {}),
      type: f.type,
      content: kit.contents.get(f.path) ?? "",
    })),
    ...(m.cssVars ? { cssVars: m.cssVars } : {}),
    ...(m.css ? { css: m.css } : {}),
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

/** The part's `kit` record, validated against the sites contract. */
export function kitRecord(kit: LoadedKit, origin = DEFAULT_ORIGIN): PartKit {
  const m = kit.manifest;
  const url = registryUrl(m, origin);
  const has = (key: string) => key in partKitSchema.shape;
  const files = m.files.map(
    (f) => f.target?.replace(/^~\//, "") ?? `${INSTALL_DIR[f.type]}/${path.basename(f.path)}`,
  );
  // kh1 (@cc/core/kit-hash): the same recipe the sites gate and verify use, over the shipped bytes.
  const hash = kitHashFromDir(files, kit.dir);
  if (!hash) throw new Error(`${m.site}/${m.part}: a kit file is missing, cannot hash`);
  return partKitSchema.parse({
    kind: m.kind,
    licence: m.licence,
    ...(m.basis ? { basis: m.basis } : {}),
    registryUrl: url,
    installCmd: `npx shadcn@latest add ${url}`,
    files,
    fixes: m.fixes,
    credit: m.credit,
    ...(m.cleanRoom ? { cleanRoom: m.cleanRoom } : {}),
    ...(m.sourceFiles ? { sourceFiles: m.sourceFiles } : {}),
    ...(m.thirdParty && has("thirdParty") ? { thirdParty: m.thirdParty } : {}),
    ...(m.wiring && has("wiring") ? { wiring: m.wiring } : {}),
    ...(m.theme && has("theme") ? { theme: m.theme } : {}),
    // Written once the contract has the field.
    ...(has("registryPath") ? { registryPath: registryPath(m) } : {}),
    hash,
  });
}

export const recordPath = (m: KitManifest) => path.join(RECORDS_DIR, m.site, `${m.part}.json`);

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function build(origin = DEFAULT_ORIGIN, { check = false } = {}): number {
  const kits = loadKits(ITEMS_DIR);
  let problems = 0;
  const originProblem = checkOrigin(origin);
  if (originProblem) {
    console.error(originProblem);
    return 1;
  }
  for (const kit of kits) {
    for (const p of [...lintKit(kit), ...provenanceProblems(kit.manifest)]) {
      problems++;
      console.error(`${kit.manifest.site}/${kit.manifest.part}: ${p}`);
    }
  }
  if (problems) return problems;

  if (check) {
    for (const kit of kits) {
      const m = kit.manifest;
      const file = recordPath(m);
      if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== json(kitRecord(kit, origin))) {
        problems++;
        console.error(`records/${m.site}/${m.part}.json is stale (run \`bun run build-kits\`)`);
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
  for (const kit of kits) {
    const m = kit.manifest;
    const file = recordPath(m);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, json(kitRecord(kit, origin)));
    console.log(`records/${m.site}/${m.part}.json`);
  }
  return 0;
}

if (import.meta.main) {
  const origin = process.env.KITS_ORIGIN ?? DEFAULT_ORIGIN;
  const problems = build(origin, { check: process.argv.includes("--check") });
  if (problems) process.exit(1);
}
