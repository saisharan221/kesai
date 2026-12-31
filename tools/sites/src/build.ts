/**
 * Turn `content/` into a publishable bundle, with no credentials and no network:
 *
 *   dist/sites/<site>/<screen>-<variant>-<hash>.webp   screenshots under content-hashed keys
 *   dist/sites/<site>/<screen>-thumb-<hash>.webp       960px gallery card (desktop light)
 *   dist/rows.json                                     sites, screens and parts for the database
 *
 *   bun run build-sites [--only plane,gitlab]
 *
 * Hashed keys never change content, so R2 serves them as immutable and a re-publish of the same
 * content uploads nothing new.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  boxToPixels,
  isLegacyPart,
  type PartBox,
  type PartCrop,
  type PartDeep,
  type PartVerification,
  type PublishedPartState,
  type ScreenTheme,
  type ScreenVariant,
} from "@cc/core/sites";
import type { NewSite, NewSitePart, NewSiteScreen } from "@cc/db";
import sharp, { type Sharp } from "sharp";
import {
  type CropMargin,
  imageFile,
  logoFile,
  type Part,
  type Screen,
  type Site,
  screenSourceUrl,
  siteDir,
  stateSourceFile,
} from "./content.ts";
import { type GateResult, gateEnforced, gateSite, partOutcome, siteOutcome } from "./gate.ts";
import { licencesDirFor, readLicenceRecord } from "./licences.ts";
import { CONTENT_DIR, DIST_DIR, onlyList, REPO_ROOT } from "./paths.ts";
import { loadTeardowns } from "./records.ts";

export const THUMB_WIDTH = 960;

/** JSON-safe rows (dates as ISO strings), exactly what publish writes. */
export interface Rows {
  generatedAt: string;
  /** The sites a `--only` build covered; publish deletes nothing outside them. Absent: all. */
  only?: string[];
  sites: Omit<NewSite, "updatedAt">[];
  screens: (Omit<NewSiteScreen, "updatedAt" | "capturedAt"> & { capturedAt: string })[];
  parts: Omit<NewSitePart, "updatedAt">[];
}

export function shortHash(data: Buffer): string {
  return crypto.createHash("sha256").update(data).digest("hex").slice(0, 10);
}

/** `sites/<site>/<screen>-<variant>-<hash>.webp` */
export function imageKey(site: string, screen: string, variant: string, hash: string): string {
  return `sites/${site}/${screen}-${variant}-${hash}.webp`;
}

/** Widest crop stored; cards and the inspector show crops at up to ~600 CSS px (2× density). */
export const CROP_MAX_WIDTH = 1400;

/**
 * The crop for a part box. `margin` px of the surface it sits on, not its neighbours (fragments
 * of nearby UI read as broken). A part captured with `pad: 0` is cropped to its box exactly: it
 * sits flush against other UI (a docked panel) or floats over it, so any margin is a neighbour's
 * pixels.
 */
export function cropRect(box: PartBox, width: number, height: number, margin: CropMargin = 10) {
  const rect = boxToPixels(box, width, height);
  const m = growMargin(margin, 0);
  const left = Math.max(0, rect.left - m.left);
  const top = Math.max(0, rect.top - m.top);
  return {
    left,
    top,
    width: Math.min(width, rect.left + rect.width + m.right) - left,
    height: Math.min(height, rect.top + rect.height + m.bottom) - top,
  };
}

/** A margin per side, with `by` px more on each. */
export function growMargin(margin: CropMargin, by: number) {
  const m =
    typeof margin === "number"
      ? { top: margin, right: margin, bottom: margin, left: margin }
      : margin;
  return { top: m.top + by, right: m.right + by, bottom: m.bottom + by, left: m.left + by };
}

/** The most common colour on the crop's outer edge (by coarse bucket), as #rrggbb. */
export async function edgeTone(image: Sharp): Promise<string> {
  const { data, info } = await image
    .clone()
    .resize(48, 48, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const counts = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (x > 1 && y > 1 && x < info.width - 2 && y < info.height - 2) continue;
      const i = (y * info.width + x) * 3;
      const r = data[i] ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const bucket = counts.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
      bucket.n++;
      bucket.r += r;
      bucket.g += g;
      bucket.b += b;
      counts.set(key, bucket);
    }
  }
  const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  if (!best) return "#808080";
  const hex = (v: number) =>
    Math.round(v / best.n)
      .toString(16)
      .padStart(2, "0");
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`;
}

/** Build margin for a part: its own, else none when it was captured flush (`pad: 0`). */
export const cropMargin = (part: { pad: number; margin?: CropMargin }): CropMargin =>
  part.margin ?? (part.pad === 0 ? 0 : 10);

async function cropOne(file: Buffer, box: PartBox, margin: CropMargin = 10) {
  const meta = await sharp(file).metadata();
  const rect = cropRect(box, meta.width ?? 1, meta.height ?? 1, margin);
  const cut = sharp(file).extract(rect);
  const data = await cut
    .clone()
    .resize({ width: CROP_MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80, effort: 6 })
    .toBuffer();
  const out = await sharp(data).metadata();
  return {
    data,
    width: out.width ?? rect.width,
    height: out.height ?? rect.height,
    tone: await edgeTone(cut),
  };
}

/**
 * The part's deep capture with each recording (webm) and its frames stored under content-hashed
 * keys, `sites/<site>/<screen>-<part>-<flow>-<variant>-<hash>.webm` (frames `…-NN-…webp`). A
 * recording listed in the evidence but missing on disk fails the build.
 */
export function deepAssets(
  site: Site,
  screen: Screen,
  part: Part,
  files: Files,
  contentDir = CONTENT_DIR,
): PartDeep | null {
  const deep = part.deep;
  if (!deep) return null;
  const store = (rel: string, name: string, ext: string) => {
    const file = path.join(siteDir(site.slug, contentDir), rel);
    if (!fs.existsSync(file)) {
      throw new Error(`${site.slug}/${screen.slug}/${part.slug}: recording ${rel} is missing`);
    }
    const data = fs.readFileSync(file);
    const key = `sites/${site.slug}/${screen.slug}-${part.slug}-${name}-${shortHash(data)}.${ext}`;
    files.put(key, data);
    return key;
  };
  return {
    ...deep,
    recordings: deep.recordings.map((r) => ({
      ...r,
      file: store(r.file, `${r.flow}-${r.variant}`, "webm"),
      frames: r.frames.map((f, i) =>
        store(f, `${r.flow}-${String(i + 1).padStart(2, "0")}-${r.variant}`, "webp"),
      ),
    })),
  };
}

/**
 * The part's verification with each kit render stored under a content-hashed key,
 * `sites/<site>/<screen>-<part>-kit-<state>-<variant>-<hash>.webp`. A render listed but missing on
 * disk fails the build.
 */
export function verificationAssets(
  site: Site,
  screen: Screen,
  part: Part,
  files: Files,
  repoRoot = REPO_ROOT,
): PartVerification | null {
  const v = part.verification;
  if (!v) return null;
  if (!v.renders?.length) return v;
  return {
    ...v,
    renders: v.renders.map((r) => {
      const file = path.join(repoRoot, r.key);
      if (!fs.existsSync(file)) {
        throw new Error(`${site.slug}/${screen.slug}/${part.slug}: kit render ${r.key} is missing`);
      }
      const data = fs.readFileSync(file);
      const key = `sites/${site.slug}/${screen.slug}-${part.slug}-kit-${r.state}-${r.variant}-${shortHash(data)}.webp`;
      const size = webpSize(data);
      if (!size) {
        throw new Error(
          `${site.slug}/${screen.slug}/${part.slug}: kit render ${r.key} is not a WebP`,
        );
      }
      files.put(key, data);
      return { ...r, key, ...size };
    }),
  };
}

/** The part's kit with its posters stored under content-hashed keys. */
export function kitAssets(
  site: Site,
  screen: Screen,
  part: Part,
  files: Files,
  repoRoot = REPO_ROOT,
): Part["kit"] | null {
  const kit = part.kit;
  if (!kit?.preview) return kit ?? null;
  const store = (file: string, name: string) => {
    const data = fs.readFileSync(path.join(repoRoot, file));
    const key = `sites/${site.slug}/${screen.slug}-${part.slug}-poster-${name}-${shortHash(data)}.webp`;
    files.put(key, data);
    return key;
  };
  const { desktop, phone } = kit.preview;
  return {
    ...kit,
    preview: {
      desktop: {
        ...desktop,
        light: store(desktop.light, "desktop-light"),
        dark: store(desktop.dark, "desktop-dark"),
      },
      phone: {
        ...phone,
        light: store(phone.light, "phone-light"),
        dark: store(phone.dark, "phone-dark"),
      },
    },
  };
}

/** A WebP's pixel size from its header (VP8, VP8L or VP8X), or null when it is not one. */
export function webpSize(b: Buffer): { width: number; height: number } | null {
  if (
    b.length < 30 ||
    b.toString("ascii", 0, 4) !== "RIFF" ||
    b.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return null;
  }
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  if (chunk === "VP8L" && b[20] === 0x2f) {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 " && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) {
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  return null;
}

interface Files {
  /** R2 key → bytes. */
  put(key: string, data: Buffer): void;
}

/**
 * Whether a transparent icon is a dark or a light mark (by its visible pixels), so the page can
 * give it a tile only where it would vanish. Opaque icons return null.
 */
export async function logoTone(png: Buffer): Promise<"dark" | "light" | null> {
  const { data, info } = await sharp(png)
    .resize(48, 48, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let transparent = 0;
  let lum = 0;
  let seen = 0;
  for (let i = 0; i < info.width * info.height; i++) {
    const a = data[i * 4 + 3] ?? 0;
    if (a < 200) transparent++;
    if (a < 128) continue;
    const r = data[i * 4] ?? 0;
    const g = data[i * 4 + 1] ?? 0;
    const b = data[i * 4 + 2] ?? 0;
    lum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    seen++;
  }
  if (transparent < info.width * info.height * 0.05 || !seen) return null;
  const mean = lum / seen;
  return mean < 0.3 ? "dark" : mean > 0.8 ? "light" : null;
}

/** Mean relative luminance of an image, 0–1 (sampled small). */
export async function meanLuminance(image: Buffer): Promise<number> {
  const { data, info } = await sharp(image)
    .resize(96, 60, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  const n = info.width * info.height;
  for (let i = 0; i < n; i++) {
    sum +=
      (0.2126 * (data[i * 3] ?? 0) +
        0.7152 * (data[i * 3 + 1] ?? 0) +
        0.0722 * (data[i * 3 + 2] ?? 0)) /
      255;
  }
  return n ? sum / n : 1;
}

/**
 * Themes a screen is shown in, measured: the "light" capture of a dark-only product is dark, and
 * a dark variant adds "dark".
 */
export async function screenThemes(light: Buffer, hasDark: boolean): Promise<("light" | "dark")[]> {
  const base = (await meanLuminance(light)) < 0.4 ? "dark" : "light";
  return hasDark && base === "light" ? ["light", "dark"] : [base];
}

/**
 * The measured theme of each screen's light capture (what its specs were measured on), for the
 * quality gate's spec sanity check. Screens without a light screenshot map to null.
 */
export async function siteThemes(
  site: Site,
  contentDir = CONTENT_DIR,
): Promise<Map<string, ScreenTheme | null>> {
  const themes = new Map<string, ScreenTheme | null>();
  for (const screen of site.screens) {
    const file = imageFile(site.slug, screen.slug, "light", contentDir);
    themes.set(
      screen.slug,
      fs.existsSync(file) ? ((await screenThemes(fs.readFileSync(file), false))[0] ?? null) : null,
    );
  }
  return themes;
}

/** Approved parts that fail the quality gate, on a site where it is enforced. */
function blockersOf(site: Site, results: readonly GateResult[]): string[] {
  if (!gateEnforced(site)) return [];
  return results
    .filter((r) => r.part.status === "approved" && r.failures.length)
    .map((r) => `${site.slug}/${r.id}: ${r.failures.map((f) => f.message).join("; ")}`);
}

/** Approved parts of a source-traced site that fail the quality gate: the build refuses them. */
export async function gateBlockers(site: Site, contentDir = CONTENT_DIR): Promise<string[]> {
  return blockersOf(
    site,
    gateSite(
      site,
      await siteThemes(site, contentDir),
      readLicenceRecord(site.slug, licencesDirFor(contentDir)),
    ),
  );
}

/** Crop every captured state of a part, per variant, from its own screenshot. */
async function stateCrops(
  site: Site,
  screen: Site["screens"][number],
  part: Site["screens"][number]["parts"][number],
  files: Files,
  contentDir: string,
): Promise<PublishedPartState[]> {
  const out: PublishedPartState[] = [];
  for (const st of part.states ?? []) {
    const crops: PublishedPartState["crops"] = {};
    for (const variant of st.variants) {
      const box = variant === "phone" ? (st.boxPhone ?? part.boxPhone) : (st.box ?? part.box);
      const file = stateSourceFile(site.slug, screen, part.slug, st.state, variant, contentDir);
      if (!box || !file) {
        throw new Error(
          `${site.slug}/${screen.slug}/${part.slug}: no ${variant} image or box for state ${st.state}`,
        );
      }
      const c = await cropOne(fs.readFileSync(file), box, cropMargin(part));
      const key = imageKey(
        site.slug,
        screen.slug,
        `${part.slug}-${st.state}-${variant}`,
        shortHash(c.data),
      );
      files.put(key, c.data);
      crops[variant] = { key, width: c.width, height: c.height, tone: c.tone };
    }
    out.push({ ...st, crops });
  }
  return out;
}

export async function buildSite(
  site: Site,
  files: Files,
  contentDir = CONTENT_DIR,
): Promise<Omit<Rows, "generatedAt">> {
  let logo: { key: string; tone: "dark" | "light" | null } | null = null;
  const logoPath = logoFile(site.slug, contentDir);
  if (fs.existsSync(logoPath)) {
    const data = fs.readFileSync(logoPath);
    const key = `sites/${site.slug}/logo-${shortHash(data)}.png`;
    files.put(key, data);
    logo = { key, tone: await logoTone(data) };
  }
  const checkedAt = new Date().toISOString();
  const results = gateSite(
    site,
    await siteThemes(site, contentDir),
    readLicenceRecord(site.slug, licencesDirFor(contentDir)),
  );
  const gateById = new Map(results.map((r) => [r.id, partOutcome(r.failures, checkedAt)]));
  const blockers = blockersOf(site, results);
  if (blockers.length) {
    throw new Error(`Approved parts fail the quality gate:\n  ${blockers.join("\n  ")}`);
  }
  const screens: Rows["screens"] = [];
  const parts: Rows["parts"] = [];
  for (const [i, screen] of site.screens.entries()) {
    if (
      !screen.variants.includes("light") ||
      !screen.width ||
      !screen.height ||
      !screen.capturedAt
    ) {
      throw new Error(`${site.slug}/${screen.slug} is not captured yet`);
    }
    const keys: Partial<Record<ScreenVariant | "thumb", string>> = {};
    for (const variant of screen.variants) {
      const data = fs.readFileSync(imageFile(site.slug, screen.slug, variant, contentDir));
      const key = imageKey(site.slug, screen.slug, variant, shortHash(data));
      files.put(key, data);
      keys[variant] = key;
    }
    const thumb = await sharp(
      fs.readFileSync(imageFile(site.slug, screen.slug, "light", contentDir)),
    )
      .resize({ width: THUMB_WIDTH, withoutEnlargement: true })
      .webp({ quality: 72, effort: 6 })
      .toBuffer();
    keys.thumb = imageKey(site.slug, screen.slug, "thumb", shortHash(thumb));
    files.put(keys.thumb, thumb);
    const screenId = `${site.slug}/${screen.slug}`;
    const light = fs.readFileSync(imageFile(site.slug, screen.slug, "light", contentDir));
    const dark = keys.dark
      ? fs.readFileSync(imageFile(site.slug, screen.slug, "dark", contentDir))
      : null;
    screens.push({
      id: screenId,
      siteSlug: site.slug,
      slug: screen.slug,
      title: screen.title,
      position: i,
      imageLight: keys.light ?? "",
      imageDark: keys.dark ?? null,
      imagePhone: keys.phone ?? null,
      thumb: keys.thumb,
      width: screen.width,
      height: screen.height,
      phoneWidth: keys.phone ? (screen.phoneWidth ?? null) : null,
      phoneHeight: keys.phone ? (screen.phoneHeight ?? null) : null,
      capturedAt: screen.capturedAt,
      sourceUrl: screenSourceUrl(site, screen),
      route: screen.route ?? null,
      patterns: screen.patterns,
      mode: screen.mode ?? null,
      density: screen.density ?? null,
      themes: await screenThemes(light, Boolean(keys.dark)),
      why: screen.why,
      specs: screen.specs ?? null,
      referenceStatus: screen.reference,
    });
    for (const [j, part] of screen.parts.entries()) {
      if (!part.box) continue;
      const states =
        part.status === "hidden" ? [] : await stateCrops(site, screen, part, files, contentDir);
      // A part captured in states (a menu, a popover) is pictured by its default state: the
      // screen shot has it closed, so a crop of the screen would show the page behind it.
      const lead = states.find((st) => st.state === "default")?.crops;
      let crop: PartCrop | null = null;
      if (lead?.light) {
        crop = {
          light: lead.light.key,
          dark: lead.dark?.key ?? null,
          width: lead.light.width,
          height: lead.light.height,
          tone: { light: lead.light.tone, dark: lead.dark?.tone ?? null },
        };
      } else if (part.status !== "hidden") {
        const l = await cropOne(light, part.box, cropMargin(part));
        const lightKey = imageKey(
          site.slug,
          screen.slug,
          `${part.slug}-crop-light`,
          shortHash(l.data),
        );
        files.put(lightKey, l.data);
        let darkKey: string | null = null;
        let darkTone: string | null = null;
        if (dark) {
          const d = await cropOne(dark, part.box, cropMargin(part));
          darkKey = imageKey(site.slug, screen.slug, `${part.slug}-crop-dark`, shortHash(d.data));
          files.put(darkKey, d.data);
          darkTone = d.tone;
        }
        crop = {
          light: lightKey,
          dark: darkKey,
          width: l.width,
          height: l.height,
          tone: { light: l.tone, dark: darkTone },
        };
      }
      parts.push({
        id: `${screenId}/${part.slug}`,
        screenId,
        siteSlug: site.slug,
        slug: part.slug,
        label: part.label,
        componentType: part.type,
        position: j,
        box: part.box,
        boxPhone: keys.phone ? (part.boxPhone ?? null) : null,
        crop,
        builtWith: part.builtWith?.tag ?? null,
        builtWithName: part.builtWith?.name ?? null,
        builtWithUrl: part.builtWith?.url ?? null,
        builtWithNote: part.builtWith?.note ?? null,
        notes: part.notes,
        // An honest "no match" publishes no machine suggestions next to it.
        matches: part.noMatch ? [] : part.matches,
        status: part.status,
        source: part.source ?? null,
        states,
        a11y: part.a11y ?? null,
        // "No match" is said only after a reviewer signed it off, never by default.
        noMatch: part.noMatch && part.review?.by && part.review.at ? part.noMatch : null,
        kit: part.status === "hidden" ? (part.kit ?? null) : kitAssets(site, screen, part, files),
        verification:
          part.status === "hidden" ? null : verificationAssets(site, screen, part, files),
        summary: part.summary ?? null,
        deep: part.status === "hidden" ? null : deepAssets(site, screen, part, files, contentDir),
        legacy: isLegacyPart(part),
        // Only a completed review is public (who approved it and when); notes stay in git.
        review:
          part.review?.checklist && part.review.by && part.review.at
            ? { checklist: part.review.checklist, by: part.review.by, at: part.review.at }
            : null,
        gate: gateById.get(`${screen.slug}/${part.slug}`) ?? null,
      });
    }
  }
  return {
    sites: [
      {
        slug: site.slug,
        name: site.name,
        url: site.url,
        category: site.category,
        summary: site.summary,
        ossAlternativeTo: site.ossAlternativeTo,
        captureMethod: site.captureMethod,
        licence: site.licence ?? null,
        repo: site.repo ?? null,
        version: site.version ?? null,
        seed: site.seed ?? null,
        gate: siteOutcome(results, checkedAt),
        designMd: site.designMd
          ? fs.readFileSync(path.join(siteDir(site.slug, contentDir), site.designMd), "utf8")
          : null,
        legacy: site.screens.every((sc) => sc.parts.every((p) => isLegacyPart(p))),
        builtWith: site.builtWith,
        position: site.position,
        hero: site.hero ? `${site.slug}/${site.hero}` : null,
        logo: logo ? { key: logo.key, tone: logo.tone } : null,
        archived: site.archived,
      },
    ],
    screens,
    parts,
  };
}

export async function buildAll(
  sites: readonly Site[],
  outDir = DIST_DIR,
  only?: readonly string[],
): Promise<Rows> {
  fs.rmSync(outDir, { recursive: true, force: true });
  const files: Files = {
    put(key, data) {
      const file = path.join(outDir, key);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, data);
    },
  };
  const rows: Rows = {
    generatedAt: new Date().toISOString(),
    ...(only?.length ? { only: [...only] } : {}),
    sites: [],
    screens: [],
    parts: [],
  };
  for (const site of sites) {
    const built = await buildSite(site, files);
    rows.sites.push(...built.sites);
    rows.screens.push(...built.screens);
    rows.parts.push(...built.parts);
  }
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "rows.json"), `${JSON.stringify(rows, null, 2)}\n`);
  return rows;
}

if (import.meta.main) {
  try {
    const only = onlyList(process.argv);
    const rows = await buildAll(loadTeardowns(only), DIST_DIR, only);
    const bytes = fs
      .readdirSync(path.join(DIST_DIR, "sites"), { recursive: true })
      .map((f) => path.join(DIST_DIR, "sites", String(f)))
      .filter((f) => fs.statSync(f).isFile())
      .reduce((n, f) => n + fs.statSync(f).size, 0);
    console.log(
      `[build] ${rows.sites.length} sites, ${rows.screens.length} screens, ${rows.parts.length} parts, ${(bytes / 1024 / 1024).toFixed(1)} MB of images → ${DIST_DIR}`,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
