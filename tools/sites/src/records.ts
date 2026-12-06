// Kit and verification records written by other tools, merged into parts at check and build:
//
//   tools/kits/records/<site>/<part>.json     a kit (partKitSchema), written by tools/kits (D)
//   tools/verify/results/<site>/<part>.json   a verification (+ original, + raw runs), tools/verify (E)
//
// `<part>` is the part slug; it must name exactly one part of the site. A record for a part that
// does not exist is an error, so a renamed part cannot silently lose its kit.
import fs from "node:fs";
import path from "node:path";
import { partKitSchema, verificationFileSchema } from "@cc/core/sites";
import { loadSites, type Site } from "./content.ts";
import { REPO_ROOT } from "./paths.ts";

export const KITS_DIR = path.join(REPO_ROOT, "tools/kits/records");
export const VERIFY_DIR = path.join(REPO_ROOT, "tools/verify/results");

export interface RecordDirs {
  kits?: string;
  verify?: string;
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
 * A copy of the site with each part's kit and verification attached from their record files.
 * Throws on an invalid record, a record for an unknown or ambiguous part, or a part that also
 * carries the same record inline.
 */
export function attachRecords(site: Site, dirs: RecordDirs = {}): Site {
  const kits = readRecords(dirs.kits ?? KITS_DIR, site.slug);
  const results = readRecords(dirs.verify ?? VERIFY_DIR, site.slug);
  if (!kits.size && !results.size) return site;
  const bySlug = new Map<string, number>();
  for (const screen of site.screens) {
    for (const part of screen.parts) bySlug.set(part.slug, (bySlug.get(part.slug) ?? 0) + 1);
  }
  const where = (kind: string, slug: string) => `${kind} record ${site.slug}/${slug}.json`;
  for (const [kind, records] of [
    ["kit", kits],
    ["verification", results],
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
          next.verification = parsed.data;
        }
        return next;
      }),
    })),
  };
}

/** Every site (or only these) with its kit and verification records attached. */
export function loadTeardowns(only?: readonly string[], dirs: RecordDirs = {}): Site[] {
  return loadSites(undefined, only).map((site) => attachRecords(site, dirs));
}
