/**
 * The part data the suite and the visual score are built from: a part's keyboard checks, role and
 * captured states, read from the Sites content in this repo (`tools/sites/content/<site>`).
 *
 * The original state crops are cut here from the captured screenshots with the same box
 * build-sites uses. Those screenshots are the source of `dist/sites/<site>/` crops, and they
 * don't need a build first.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type RecordedCheck, type SuiteCheck, suiteFor } from "./checks.ts";
import type { RecordedAxeRule } from "./suite.ts";
import type { Margin } from "./visual.ts";

export const VERIFY_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** Sites content; `KESAI_CONTENT_DIR` points at another checkout (e.g. an integration branch). */
export const CONTENT_DIR =
  process.env.KESAI_CONTENT_DIR ?? path.resolve(VERIFY_DIR, "..", "sites", "content");
export const RESULTS_DIR = path.join(VERIFY_DIR, "results");

export type Variant = "light" | "dark" | "phone";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OriginalState {
  state: string;
  variant: Variant;
  /** The full screenshot the state was captured in. */
  file: string;
  /** The part's box in that screenshot, relative 0–1. */
  box: Box;
  /**
   * Image px of margin around the box, as build-sites crops it: the part's own `margin`, else none
   * for a part captured flush (`pad: 0`), else 10. The kit's render gets the same margin.
   */
  margin: Margin;
  /**
   * CSS px the capture added around the element on each side (`pad`, default 4), clamped at the
   * viewport edge: the box is the element plus this.
   */
  pad: number;
  note?: string;
}

export interface PartData {
  site: string;
  part: string;
  label: string;
  type: string;
  role: string;
  /**
   * The original's axe run, if the capture made one: the rules it violated (empty when clean).
   * Absent: axe never ran on the original, so no rule can be called "new".
   */
  axe?: { rules: RecordedAxeRule[] };
  checks: SuiteCheck[];
  states: OriginalState[];
  /**
   * States the part data lists but that can't be scored: no screenshot, or no box. They are
   * reported with the visual score, never silently dropped.
   */
  missing: { state: string; variant: Variant; reason: string }[];
  /** Viewport the original was captured at (desktop). */
  viewport: { width: number; height: number };
}

interface RawPart {
  slug: string;
  label: string;
  type: string;
  box?: Box;
  boxPhone?: Box;
  /** Capture padding; build-sites crops with no margin when it is 0 (default 4)… */
  pad?: number;
  /** …unless the part says how much its pictures keep around the box. */
  margin?: Margin;
  states?: { state: string; variants: Variant[]; note?: string; box?: Box; boxPhone?: Box }[];
  a11y?: {
    role: string;
    keyboard?: RecordedCheck[];
    axe?: { violations: number; rules?: RecordedAxeRule[] };
  };
}

interface RawScreen {
  slug: string;
  width?: number;
  height?: number;
  parts?: RawPart[];
}

export function parseTarget(target: string): { site: string; part: string } {
  const m = /^([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(target);
  if (!m?.[1] || !m[2])
    throw new Error(`Expected <site>/<part>, e.g. twenty/command-menu, not "${target}"`);
  return { site: m[1], part: m[2] };
}

export function loadPart(site: string, part: string, contentDir = CONTENT_DIR): PartData {
  const file = path.join(contentDir, site, "site.json");
  if (!fs.existsSync(file)) throw new Error(`No site "${site}" (looked for ${file})`);
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { screens?: RawScreen[] };
  for (const screen of raw.screens ?? []) {
    const p = screen.parts?.find((x) => x.slug === part);
    if (!p) continue;
    if (!p.a11y) throw new Error(`${site}/${part} has no a11y record to build a suite from`);
    const states: OriginalState[] = [];
    const missing: PartData["missing"] = [];
    for (const s of p.states ?? []) {
      for (const variant of s.variants) {
        const box = variant === "phone" ? (s.boxPhone ?? p.boxPhone) : (s.box ?? p.box);
        const shot = path.join(
          contentDir,
          site,
          `${screen.slug}.${part}.${s.state}.${variant}.webp`,
        );
        if (!box) {
          missing.push({ state: s.state, variant, reason: "no measured box in the capture" });
          continue;
        }
        if (!fs.existsSync(shot)) {
          missing.push({
            state: s.state,
            variant,
            reason: `no screenshot (${path.basename(shot)})`,
          });
          continue;
        }
        states.push({
          state: s.state,
          variant,
          file: shot,
          box,
          margin: p.margin ?? ((p.pad ?? 4) === 0 ? 0 : 10),
          pad: p.pad ?? 4,
          ...(s.note ? { note: s.note } : {}),
        });
      }
    }
    return {
      site,
      part,
      label: p.label,
      type: p.type,
      role: p.a11y.role,
      checks: suiteFor(p.a11y.keyboard ?? []),
      ...(p.a11y.axe ? { axe: { rules: p.a11y.axe.rules ?? [] } } : {}),
      states,
      missing,
      viewport: { width: screen.width ?? 1440, height: screen.height ?? 900 },
    };
  }
  throw new Error(`No part "${part}" in ${site}`);
}

/** The screenshot file names a site's parts reference: `<screen>.<part>.<state>.<variant>.webp`. */
function shotNames(raw: { screens?: RawScreen[] }, part: string): string[] {
  const out: string[] = [];
  for (const screen of raw.screens ?? []) {
    const p = screen.parts?.find((x) => x.slug === part);
    for (const s of p?.states ?? []) {
      for (const v of s.variants) out.push(`${screen.slug}.${part}.${s.state}.${v}.webp`);
    }
  }
  return out;
}

/**
 * Fetch a part's data and original captures from `base` (a URL serving the content layout:
 * `<base>/<site>/site.json` and `<base>/<site>/<screen>.<part>.<state>.<variant>.webp`) into
 * `cacheDir`, and return that folder for `loadPart`. A screenshot the server doesn't have stays
 * missing and is reported as such.
 */
export async function fetchContent(
  base: string,
  site: string,
  part: string,
  cacheDir: string,
): Promise<string> {
  const root = base.endsWith("/") ? base : `${base}/`;
  const get = async (rel: string) => {
    const res = await fetch(new URL(rel, root));
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  };
  const json = await get(`${site}/site.json`);
  if (!json) throw new Error(`No site.json at ${new URL(`${site}/site.json`, root)}`);
  const dir = path.join(cacheDir, site);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "site.json"), json);
  const raw = JSON.parse(new TextDecoder().decode(json)) as { screens?: RawScreen[] };
  for (const name of shotNames(raw, part)) {
    const bytes = await get(`${site}/${name}`);
    const file = path.join(dir, name);
    // Names come from the downloaded site.json: keep every write inside the cache folder.
    if (path.relative(dir, file).startsWith("..") || path.isAbsolute(path.relative(dir, file))) {
      throw new Error(`${site}/site.json names a file outside its folder: ${name}`);
    }
    if (bytes) fs.writeFileSync(file, bytes);
    else fs.rmSync(file, { force: true });
  }
  return cacheDir;
}

/** `--content`: a URL is fetched into `cacheDir`; a folder is used as is; absent, the repo's. */
export async function resolveContent(
  source: string | undefined,
  site: string,
  part: string,
  cacheDir: string,
) {
  if (!source) return CONTENT_DIR;
  if (/^https?:\/\//.test(source)) return fetchContent(source, site, part, cacheDir);
  return path.resolve(source);
}
