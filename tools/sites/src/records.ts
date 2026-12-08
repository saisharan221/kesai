// Kit and verification records written by other tools, merged into parts at check and build:
//
//   tools/kits/records/<site>/<part>.json     a kit (partKitSchema), written by tools/kits (D)
//   tools/verify/results/<site>/<part>.json   a verification (+ original, + raw runs), tools/verify (E)
//   content/<site>/evidence/<part>.json        deep capture (measured, recordings, screen reader), A
//
// `<part>` is the part slug; it must name exactly one part of the site. A record for a part that
// does not exist is an error, so a renamed part cannot silently lose its kit.
import fs from "node:fs";
import path from "node:path";
import { kitHashFromDir } from "@cc/core/kit-hash";
import {
  evidenceOf,
  type KitRender,
  kitPreviewSchema,
  kitRenderSchema,
  partKitSchema,
  verificationFileSchema,
} from "@cc/core/sites";
import { POSTERS_DIR, type PosterFile, posterSource } from "../../kits/src/poster.ts";
import { loadSites, type Site } from "./content.ts";
import { CONTENT_DIR, REPO_ROOT } from "./paths.ts";

export const KITS_DIR = path.join(REPO_ROOT, "tools/kits/records");
export const VERIFY_DIR = path.join(REPO_ROOT, "tools/verify/results");
/** Kit item sources, `<site>/<part>/<file>`: the files the kit hash is computed from. */
export const KIT_ITEMS_DIR = path.join(REPO_ROOT, "tools/kits/items");

export interface RecordDirs {
  kits?: string;
  /** Kit posters (`<posters>/<site>/<part>/`), attached as `kit.preview`. */
  posters?: string;
  verify?: string;
  /** Kit item sources (`<items>/<site>/<part>/`), hashed into `kit.hash`. */
  items?: string;
  /** The content folder; evidence is read from `<content>/<site>/evidence/`. */
  content?: string;
}

function readRecords(dir: string, site: string): Map<string, unknown> {
  const folder = path.join(dir, site);
  const out = new Map<string, unknown>();
  if (!fs.existsSync(folder)) return out;
  for (const file of fs
    .readdirSync(folder)
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    const full = path.join(folder, file);
    try {
      out.set(file.slice(0, -".json".length), JSON.parse(fs.readFileSync(full, "utf8")));
    } catch (error) {
      throw new Error(`${path.relative(REPO_ROOT, full)} is not valid JSON: ${String(error)}`);
    }
  }
  return out;
}

function issues(error: { issues: { path: PropertyKey[]; message: string }[] }): string {
  return error.issues
    .slice(0, 6)
    .map((i) => `  ${i.path.map(String).join(".") || "(root)"}: ${i.message}`)
    .join("\n");
}

/** A results file that so far holds only raw `runs`, without the kit run at its top level. */
function pendingResult(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    !("behaviour" in value) &&
    !("against" in value) &&
    Array.isArray((value as { runs?: unknown }).runs)
  );
}

/**
 * The kit's captured posters (tools/kits/proof/posters.ts) as `preview`, file paths relative to
 * the repo. A poster of an older version of the kit or its demo is left out: the page then loads
 * the kit without one rather than showing the wrong picture.
 */
function posterOf(dir: string, site: string, part: string, kitHash: string | undefined) {
  const folder = path.join(dir, site, part);
  const file = path.join(folder, "poster.json");
  if (!fs.existsSync(file)) return null;
  const poster = JSON.parse(fs.readFileSync(file, "utf8")) as PosterFile;
  if (poster.source !== posterSource(site, part, kitHash)) {
    console.warn(`[records] poster ${site}/${part} is stale: run \`bun run proof:posters\``);
    return null;
  }
  const withFiles = (mode: "desktop" | "phone") => ({
    ...poster[mode],
    light: path.relative(REPO_ROOT, path.join(folder, `${mode}-light.webp`)),
    dark: path.relative(REPO_ROOT, path.join(folder, `${mode}-dark.webp`)),
  });
  return kitPreviewSchema.parse({ desktop: withFiles("desktop"), phone: withFiles("phone") });
}

const RENDER_FILE = /^kit-([a-z]+)-([a-z]+)\.webp$/;

/**
 * E's kit renders, `<verify>/<site>/<part>/kit-<state>-<variant>.webp`, as `renders` with each key
 * the file's path relative to the repo; build-sites stores them under content-hashed keys.
 */
function rendersOf(dir: string, site: string, part: string): { renders?: KitRender[] } {
  const folder = path.join(dir, site, part);
  if (!fs.existsSync(folder)) return {};
  const renders: KitRender[] = [];
  for (const file of fs.readdirSync(folder).sort()) {
    const m = RENDER_FILE.exec(file);
    if (!m) continue;
    const parsed = kitRenderSchema.safeParse({
      state: m[1],
      variant: m[2],
      key: path.relative(REPO_ROOT, path.join(folder, file)),
    });
    if (parsed.success) renders.push(parsed.data);
  }
  return renders.length ? { renders } : {};
}

/**
 * A copy of the site with each part's kit and verification attached from their record files.
 * Throws on an invalid record, a record for an unknown or ambiguous part, or a part that also
 * carries the same record inline.
 */
export function attachRecords(site: Site, dirs: RecordDirs = {}): Site {
  const kits = readRecords(dirs.kits ?? KITS_DIR, site.slug);
  const results = readRecords(dirs.verify ?? VERIFY_DIR, site.slug);
  const evidence = readRecords(path.join(dirs.content ?? CONTENT_DIR, site.slug, "evidence"), "");
  const inlineKits = site.screens.some((sc) => sc.parts.some((p) => p.kit));
  if (!kits.size && !results.size && !evidence.size && !inlineKits) return site;
  const bySlug = new Map<string, number>();
  for (const screen of site.screens) {
    for (const part of screen.parts) bySlug.set(part.slug, (bySlug.get(part.slug) ?? 0) + 1);
  }
  const where = (kind: string, slug: string) => `${kind} record ${site.slug}/${slug}.json`;
  for (const [kind, records] of [
    ["kit", kits],
    ["verification", results],
    ["evidence", evidence],
  ] as const) {
    for (const slug of records.keys()) {
      const n = bySlug.get(slug) ?? 0;
      if (n === 0) throw new Error(`${where(kind, slug)}: no part "${slug}" on ${site.slug}`);
      if (n > 1) throw new Error(`${where(kind, slug)}: part slug "${slug}" is on several screens`);
    }
  }
  return {
    ...site,
    screens: site.screens.map((screen) => ({
      ...screen,
      parts: screen.parts.map((part) => {
        const next = { ...part };
        if (kits.has(part.slug)) {
          if (part.kit) throw new Error(`${where("kit", part.slug)}: the part also has one inline`);
          const parsed = partKitSchema.safeParse(kits.get(part.slug));
          if (!parsed.success) {
            throw new Error(`${where("kit", part.slug)} is invalid:\n${issues(parsed.error)}`);
          }
          next.kit = parsed.data;
        }
        // A results file with only raw runs (E ran the original, not the kit yet) is not a
        // verification: the part stays without one, and the gate says a kit needs one.
        const result = results.get(part.slug);
        if (pendingResult(result)) {
          console.warn(`[records] ${where("verification", part.slug)}: no kit run yet, skipped`);
        } else if (results.has(part.slug)) {
          if (part.verification) {
            throw new Error(`${where("verification", part.slug)}: the part also has one inline`);
          }
          const parsed = verificationFileSchema.safeParse(results.get(part.slug));
          if (!parsed.success) {
            throw new Error(
              `${where("verification", part.slug)} is invalid:\n${issues(parsed.error)}`,
            );
          }
          next.verification = {
            ...parsed.data,
            ...rendersOf(dirs.verify ?? VERIFY_DIR, site.slug, part.slug),
          };
        }
        if (evidence.has(part.slug)) {
          let found: ReturnType<typeof evidenceOf>;
          try {
            found = evidenceOf(evidence.get(part.slug));
          } catch (error) {
            const detail =
              error && typeof error === "object" && "issues" in error
                ? issues(error as Parameters<typeof issues>[0])
                : String(error);
            throw new Error(`${where("evidence", part.slug)} is invalid:\n${detail}`);
          }
          if (found.deep) {
            if (part.deep)
              throw new Error(`${where("evidence", part.slug)}: the part also has deep`);
            next.deep = found.deep;
          }
          if (found.screenReader) {
            if (!part.a11y) {
              throw new Error(`${where("evidence", part.slug)}: a screen reader run, but no a11y`);
            }
            if (part.a11y.screenReader) {
              throw new Error(`${where("evidence", part.slug)}: a11y.screenReader is also inline`);
            }
            next.a11y = { ...part.a11y, screenReader: found.screenReader };
          }
        }
        if (next.kit) {
          // Recompute from the shipped files: a declared hash that differs is a stale record.
          const itemDir = path.join(dirs.items ?? KIT_ITEMS_DIR, site.slug, part.slug);
          const hash = kitHashFromDir(next.kit.files, itemDir);
          if (hash && next.kit.hash && next.kit.hash !== hash) {
            throw new Error(
              `${where("kit", part.slug)}: hash ${next.kit.hash} is not the kit files' ${hash}; rebuild the kits`,
            );
          }
          if (hash) next.kit = { ...next.kit, hash };
          const preview = posterOf(
            dirs.posters ?? POSTERS_DIR,
            site.slug,
            part.slug,
            next.kit.hash,
          );
          if (preview) next.kit = { ...next.kit, preview };
        }
        return next;
      }),
    })),
  };
}

/** Every site (or only these) with its kit and verification records attached. */
export function loadTeardowns(only?: readonly string[], dirs: RecordDirs = {}): Site[] {
  return loadSites(dirs.content, only).map((site) => attachRecords(site, dirs));
}
