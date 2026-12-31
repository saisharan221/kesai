// The reviewed content for every site: one human-readable `content/<slug>/site.json` per site,
// next to its compressed screenshots (`<screen>.<variant>.webp`). Capture fills in sizes and part
// boxes, match fills in `matches`, a person (or agent) sets `status` after looking at both.
import fs from "node:fs";
import path from "node:path";
import {
  BUILT_WITH_TAGS,
  builtWithClaimSchema,
  CAPTURE_METHODS,
  componentTypeSchema,
  designMdPathSchema,
  noMatchSchema,
  PART_STATUSES,
  type PartState,
  parseGithubBlob,
  partA11ySchema,
  partBoxSchema,
  partDeepSchema,
  partKitSchema,
  partMatchSchema,
  partReviewSchema,
  partSourceSchema,
  partStatesSchema,
  partSummarySchema,
  partVerificationSchema,
  repoUrlSchema,
  SCREEN_DENSITIES,
  SCREEN_MODES,
  SCREEN_PATTERNS,
  SCREEN_VARIANTS,
  type ScreenVariant,
  SITE_CATEGORIES,
  screenSpecsSchema,
  siteSeedSchema,
  siteVersionSchema,
  slugSchema,
  spdxSchema,
  whyNoteSchema,
} from "@cc/core/sites";
import { z } from "zod";
import { CONTENT_DIR } from "./paths.ts";

const selector = z.string().trim().min(1).max(300);

/** Browser steps before a screenshot: open a menu, focus an input, scroll a panel into view. */
export const captureStepSchema = z.discriminatedUnion("do", [
  z.object({ do: z.literal("click"), selector }),
  z.object({ do: z.literal("hover"), selector }),
  z.object({ do: z.literal("focus"), selector }),
  z.object({ do: z.literal("fill"), selector, text: z.string().max(200) }),
  z.object({ do: z.literal("press"), key: z.string().min(1).max(40) }),
  z.object({ do: z.literal("wait"), ms: z.number().int().min(0).max(15_000) }),
  z.object({ do: z.literal("waitFor"), selector }),
  z.object({ do: z.literal("scroll"), y: z.number().int().min(0).max(20_000) }),
]);
export type CaptureStep = z.infer<typeof captureStepSchema>;

export const captureSchema = z
  .object({
    /** Wait for this selector before anything else. */
    waitFor: selector.optional(),
    /** Extra settle time after load and steps (charts, fonts). */
    settleMs: z.number().int().min(0).max(15_000).default(1500),
    steps: z.array(captureStepSchema).max(20).default([]),
    /** Hidden before capture (cookie banners, promo bars). */
    hide: z.array(selector).max(30).default([]),
    /** Blurred before capture (avatars, names): no personal content in screenshots. */
    redact: z.array(selector).max(30).default([]),
    /** Desktop viewport. */
    viewport: z
      .object({
        width: z.number().int().min(800).max(1920),
        height: z.number().int().min(600).max(2400),
      })
      .default({ width: 1440, height: 900 }),
    /** Variants to capture. Light is always captured. */
    dark: z.union([z.boolean(), z.object({ url: z.string().url() })]).default(false),
    phone: z.boolean().default(false),
  })
  .strict();
export type CaptureConfig = z.infer<typeof captureSchema>;

const px = z.number().int().min(0).max(120);
export const cropMarginSchema = z.union([
  px,
  z.object({ top: px, right: px, bottom: px, left: px }).strict(),
]);
/** Image px kept around a box: the same on every side, or one number per side. */
export type CropMargin = z.infer<typeof cropMarginSchema>;

export const partSchema = z
  .object({
    slug: slugSchema,
    label: z.string().trim().min(1).max(60),
    /** One plain sentence: what it is and where it sits (≤ 90 characters). */
    summary: partSummarySchema.optional(),
    type: componentTypeSchema,
    /** DOM selector the capture measures for `box` (preferred: re-capturable and auditable). */
    selector: selector.optional(),
    /** Selector on the phone layout, if the part is visible there. */
    phoneSelector: selector.optional(),
    /** CSS px added on every side of the measured element; `box` and `boxPhone` include it. */
    pad: z.number().int().min(0).max(40).default(4),
    /**
     * Image px a picture of the part keeps around `box`, where the measured element is only the
     * inside of what people see (a popover's padding, the field over a list). Default: 10 on every
     * side, or none for `pad: 0`.
     */
    margin: cropMarginSchema.optional(),
    box: partBoxSchema.optional(),
    boxPhone: partBoxSchema.optional(),
    builtWith: builtWithClaimSchema.nullable().default(null),
    /** Visible style in words, for the "Build it like this" prompt. */
    notes: z.string().trim().min(1).max(400).nullable().default(null),
    status: z.enum(PART_STATUSES).default("draft"),
    /**
     * The reviewer's note (why hidden or still a draft) and, for approval under the quality gate,
     * the ticked checklist with who reviewed it and when. Old string notes still parse.
     */
    review: partReviewSchema.optional(),
    matches: z.array(partMatchSchema).max(12).default([]),
    // Sites v2 (all optional; the quality gate requires them where they apply).
    /** Where the part lives in the product's own source, at the site's pinned commit. */
    source: partSourceSchema.optional(),
    /** Interaction states the part was captured in. */
    states: partStatesSchema.optional(),
    a11y: partA11ySchema.optional(),
    /** An honest "no installable component is close enough", instead of a weak match. */
    noMatch: noMatchSchema.optional(),
    /**
     * The installable kit and its verification. Normally merged in at build from
     * `tools/kits/records/<site>/<part>.json` and `tools/verify/results/<site>/<part>.json`
     * (src/records.ts); inline here only for tests.
     */
    kit: partKitSchema.optional(),
    verification: partVerificationSchema.optional(),
    /**
     * Deep capture: measured values, keyboard recordings, screen-reader transcript. Normally
     * merged in from `content/<site>/evidence/<part>.json` (src/records.ts).
     */
    deep: partDeepSchema.optional(),
  })
  .strict()
  .refine((p) => p.selector || p.box, {
    message: "A part needs a selector (measured at capture) or a manual box",
  })
  .refine((p) => !p.noMatch || !p.matches.some((m) => m.grade), {
    message: "A part with noMatch cannot also have graded matches",
    path: ["noMatch"],
  });
export type Part = z.infer<typeof partSchema>;

export const screenSchema = z
  .object({
    slug: slugSchema,
    title: z.string().trim().min(1).max(60),
    /**
     * The public page this screen shows (public sites, https). Self-hosted screens leave it out:
     * a localhost link would be broken for readers and leak the local setup.
     */
    url: z.string().url().optional(),
    /**
     * Self-hosted: the app route captured (`/objects/companies`), resolved against the local
     * instance's origin from `selfhost/<slug>/session.ts` at capture time.
     */
    route: z
      .string()
      .max(300)
      .regex(/^\/[^\s]*$/, "A route is an absolute path such as /objects/companies")
      .optional(),
    /** Screen patterns this screen is a reference for, most fitting first. */
    patterns: z.array(z.enum(SCREEN_PATTERNS)).max(3).default([]),
    /** A product screen (platform) or a public page (website). */
    mode: z.enum(SCREEN_MODES).optional(),
    density: z.enum(SCREEN_DENSITIES).optional(),
    /**
     * Whether the whole screen is offered as a design reference (`find_references`). Approved
     * needs patterns, mode, density, 2–4 "why it works" notes and measured specs.
     */
    reference: z.enum(PART_STATUSES).default("draft"),
    /** Why a screen is not (yet) a reference, for whoever reviews it next. */
    referenceReview: z.string().trim().max(300).optional(),
    /** Short, mechanism-level observations an agent can transfer: why this screen works. */
    why: z.array(whyNoteSchema).max(4).default([]),
    capture: captureSchema.default(captureSchema.parse({})),
    capturedAt: z.string().datetime().optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    phoneWidth: z.number().int().positive().optional(),
    phoneHeight: z.number().int().positive().optional(),
    variants: z.array(z.enum(SCREEN_VARIANTS)).default([]),
    /** Measured at capture (`--specs-only` refreshes them without new screenshots). */
    specs: screenSpecsSchema.optional(),
    parts: z.array(partSchema).max(40).default([]),
  })
  .strict();
export type Screen = z.infer<typeof screenSchema>;

export const siteSchema = z
  .object({
    slug: slugSchema,
    name: z.string().trim().min(1).max(60),
    url: z.string().url(),
    category: z.enum(SITE_CATEGORIES),
    summary: z.string().trim().min(10).max(240),
    ossAlternativeTo: z.string().trim().min(1).max(60).nullable().default(null),
    captureMethod: z.enum(CAPTURE_METHODS).default("public"),
    /** Sites v2: the product's licence (SPDX), its repository and the exact version captured. */
    licence: spdxSchema.optional(),
    repo: repoUrlSchema.optional(),
    version: siteVersionSchema.optional(),
    /** Self-hosted: what the capture was seeded with; must be fictional (CHECKLIST seed-fictional). */
    seed: siteSeedSchema.optional(),
    /** DESIGN.md generated from the product's source, relative to this site's folder. */
    designMd: designMdPathSchema.optional(),
    position: z.number().int().min(0).default(100),
    /**
     * The product's own icon, fetched by `src/logo.ts` into `logo.png` next to this file.
     * `from` overrides the page read for icon links; `source` records where it came from.
     */
    logo: z
      .object({ from: z.string().url().optional(), source: z.string().url().optional() })
      .strict()
      .optional(),
    /** `<screen>/<part>`: the part that represents this site in the gallery. */
    hero: z
      .string()
      .regex(/^[a-z0-9-]+\/[a-z0-9-]+$/)
      .optional(),
    archived: z.boolean().default(false),
    builtWith: z.array(builtWithClaimSchema).max(12).default([]),
    screens: z.array(screenSchema).min(1).max(8),
  })
  .strict()
  .superRefine((site, ctx) => {
    const traced = site.captureMethod === "self-hosted" || site.repo !== undefined;
    if (traced) {
      for (const key of ["repo", "licence", "version"] as const) {
        if (site[key] === undefined) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `A ${site.captureMethod === "self-hosted" ? "self-hosted" : "source-traced"} site needs ${key}`,
          });
        }
      }
    }
    const selfHosted = site.captureMethod === "self-hosted";
    for (const [i, screen] of site.screens.entries()) {
      const issue = (key: string, message: string) =>
        ctx.addIssue({ code: "custom", path: ["screens", i, key], message });
      if (selfHosted) {
        if (!screen.route) issue("route", "A self-hosted screen needs its app route");
        if (screen.url) issue("url", "A self-hosted screen has a route, not a public url");
        if (typeof screen.capture.dark === "object") {
          issue("capture", "A self-hosted screen cannot capture dark from another url");
        }
      } else {
        if (!screen.url) issue("url", "A public screen needs its url");
        else if (!screen.url.startsWith("https://")) issue("url", "A public screen url is https");
        if (screen.route) issue("route", "Only self-hosted screens have a route");
      }
    }
    for (const [i, screen] of site.screens.entries()) {
      for (const [j, part] of screen.parts.entries()) {
        if (!part.source) continue;
        const path = ["screens", i, "parts", j, "source", "url"];
        if (!site.repo || !site.version) {
          ctx.addIssue({
            code: "custom",
            path,
            message: "A part source needs the site's repo and version",
          });
          continue;
        }
        const blob = parseGithubBlob(part.source.url);
        if (blob && blob.repo.toLowerCase() !== site.repo.toLowerCase()) {
          ctx.addIssue({
            code: "custom",
            path,
            message: `Source is in ${blob.repo}, not ${site.repo}`,
          });
        }
        if (blob && blob.commit !== site.version.commit) {
          ctx.addIssue({
            code: "custom",
            path,
            message: `Source is pinned to ${blob.commit.slice(0, 7)}, not the captured ${site.version.commit.slice(0, 7)} (${site.version.tag})`,
          });
        }
      }
    }
  });
export type Site = z.infer<typeof siteSchema>;

/**
 * Where a screen is credited to ("captured from …"). Public: the page itself. Self-hosted: the
 * source tree at the captured commit, never the local instance.
 */
export function screenSourceUrl(
  site: Pick<Site, "captureMethod" | "repo" | "version">,
  screen: Pick<Screen, "url">,
): string {
  if (site.captureMethod === "self-hosted") {
    if (!site.repo || !site.version) throw new Error("a self-hosted site needs repo and version");
    return `${site.repo}/tree/${site.version.commit}`;
  }
  if (!screen.url) throw new Error("a public screen needs a url");
  return screen.url;
}

/** A site that declares its source (repo, licence, version): the quality gate is enforced. */
export function isSourceTraced(site: Pick<Site, "captureMethod" | "repo">): boolean {
  return site.captureMethod === "self-hosted" || site.repo !== undefined;
}

export { BUILT_WITH_TAGS };

export function siteDir(slug: string, contentDir = CONTENT_DIR): string {
  return path.join(contentDir, slug);
}

export function siteFile(slug: string, contentDir = CONTENT_DIR): string {
  return path.join(siteDir(slug, contentDir), "site.json");
}

/** `content/<site>/<screen>.<variant>.webp` */
export function imageFile(
  site: string,
  screen: string,
  variant: ScreenVariant,
  contentDir = CONTENT_DIR,
): string {
  return path.join(siteDir(site, contentDir), `${screen}.${variant}.webp`);
}

/**
 * `content/<site>/<screen>.<part>.<state>.<variant>.webp`: the whole screen with the part in that
 * state. `default` may use the screen's own screenshot instead.
 */
export function stateImageFile(
  site: string,
  screen: string,
  part: string,
  state: PartState,
  variant: ScreenVariant,
  contentDir = CONTENT_DIR,
): string {
  return path.join(siteDir(site, contentDir), `${screen}.${part}.${state}.${variant}.webp`);
}

/** The screenshot a state is cut from, or null when there is none for that variant. */
export function stateSourceFile(
  site: string,
  screen: Pick<Screen, "slug" | "variants">,
  part: string,
  state: PartState,
  variant: ScreenVariant,
  contentDir = CONTENT_DIR,
): string | null {
  const own = stateImageFile(site, screen.slug, part, state, variant, contentDir);
  if (fs.existsSync(own)) return own;
  if (state === "default" && screen.variants.includes(variant)) {
    return imageFile(site, screen.slug, variant, contentDir);
  }
  return null;
}

/** `content/<site>/logo.png`: the product's own icon, 128px, unchanged otherwise. */
export function logoFile(site: string, contentDir = CONTENT_DIR): string {
  return path.join(siteDir(site, contentDir), "logo.png");
}

export function parseSite(raw: unknown, label = "site.json"): Site {
  const result = siteSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 8)
      .map((i) => `  ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`${label} is invalid:\n${issues}`);
  }
  const site = result.data;
  const screens = new Set<string>();
  if (site.hero) {
    const [heroScreen, heroPart] = site.hero.split("/");
    const found = site.screens
      .find((s) => s.slug === heroScreen)
      ?.parts.find((p) => p.slug === heroPart);
    if (!found) throw new Error(`${label}: hero ${site.hero} is not a part`);
    if (found.status === "hidden") throw new Error(`${label}: hero ${site.hero} is hidden`);
  }
  for (const screen of site.screens) {
    if (screens.has(screen.slug)) throw new Error(`${label}: duplicate screen ${screen.slug}`);
    if (new Set(screen.patterns).size !== screen.patterns.length) {
      throw new Error(`${label}: ${screen.slug} repeats a pattern`);
    }
    screens.add(screen.slug);
    const parts = new Set<string>();
    for (const part of screen.parts) {
      if (parts.has(part.slug)) {
        throw new Error(`${label}: duplicate part ${screen.slug}/${part.slug}`);
      }
      parts.add(part.slug);
    }
  }
  return site;
}

export function loadSite(slug: string, contentDir = CONTENT_DIR): Site {
  const file = siteFile(slug, contentDir);
  const site = parseSite(JSON.parse(fs.readFileSync(file, "utf8")), path.relative(".", file));
  if (site.slug !== slug) throw new Error(`${file}: slug "${site.slug}" must match its folder`);
  return site;
}

export function listSiteSlugs(contentDir = CONTENT_DIR): string[] {
  if (!fs.existsSync(contentDir)) return [];
  return fs
    .readdirSync(contentDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(contentDir, d.name, "site.json")))
    .map((d) => d.name)
    .sort();
}

export function loadSites(contentDir = CONTENT_DIR, only?: readonly string[]): Site[] {
  return listSiteSlugs(contentDir)
    .filter((slug) => !only?.length || only.includes(slug))
    .map((slug) => loadSite(slug, contentDir));
}

/** Stable, diff-friendly JSON: two-space indent, boxes and matches kept on one line each. */
export function formatSite(site: Site): string {
  // Short arrays of numbers (measured type sizes, spacing, radii) stay on one line.
  const json = JSON.stringify(site, null, 2).replace(
    /\[\n\s+(-?[\d.]+(?:,\n\s+-?[\d.]+)*)\n\s+\]/g,
    (_, items: string) => `[${items.split(/,\s+/).join(", ")}]`,
  );
  // Collapse small objects ({ x, y, w, h } and { id, score }) onto one line for readable diffs.
  return `${json.replace(
    /\{\n\s+"(x|id)": ([^\n]+)\n(?:\s+"[a-z]+": [^\n{}[\]]+\n)+\s+\}/g,
    (block) => block.replace(/\s*\n\s*/g, " "),
  )}\n`;
}

export function saveSite(site: Site, contentDir = CONTENT_DIR): void {
  const valid = parseSite(site, site.slug);
  // Written next to it and moved into place, so nothing ever reads half a file.
  const file = siteFile(site.slug, contentDir);
  fs.writeFileSync(`${file}.tmp`, formatSite(valid));
  fs.renameSync(`${file}.tmp`, file);
}

export interface ContentProblem {
  site: string;
  message: string;
}

/**
 * Everything a reviewer would otherwise have to remember: screenshots present for every captured
 * variant, every part measured, approved parts with matches, and confirmed/likely claims sourced.
 */
export function checkSite(site: Site, contentDir = CONTENT_DIR): ContentProblem[] {
  const problems: ContentProblem[] = [];
  const add = (message: string) => problems.push({ site: site.slug, message });
  if (site.designMd && !fs.existsSync(path.join(siteDir(site.slug, contentDir), site.designMd))) {
    add(`designMd ${site.designMd} does not exist`);
  }
  for (const screen of site.screens) {
    if (!screen.variants.includes("light"))
      add(`${screen.slug}: not captured yet (no light image)`);
    for (const variant of screen.variants) {
      if (!fs.existsSync(imageFile(site.slug, screen.slug, variant, contentDir))) {
        add(`${screen.slug}: missing ${variant} screenshot`);
      }
    }
    if (screen.variants.length && (!screen.width || !screen.height || !screen.capturedAt)) {
      add(`${screen.slug}: captured but missing width/height/capturedAt`);
    }
    if (!screen.patterns.length) add(`${screen.slug}: no screen pattern`);
    if (!screen.mode) add(`${screen.slug}: no mode (platform or website)`);
    if (!screen.density) add(`${screen.slug}: no density (dense, balanced or airy)`);
    if (screen.reference === "approved") {
      if (screen.why.length < 2) add(`${screen.slug}: approved reference needs 2–4 why notes`);
      if (!screen.specs || Object.keys(screen.specs.method).length === 0) {
        add(`${screen.slug}: approved reference without measured specs`);
      }
    }
    if (screen.reference === "hidden" && !screen.referenceReview) {
      add(`${screen.slug}: hidden reference without a referenceReview note`);
    }
    if (screen.specs) {
      for (const key of Object.keys(screen.specs) as (keyof typeof screen.specs)[]) {
        if (
          key !== "method" &&
          key !== "notes" &&
          screen.specs[key] !== undefined &&
          !screen.specs.method[key]
        ) {
          add(`${screen.slug}: specs.${key} has no method (how it was obtained)`);
        }
      }
    }
    for (const part of screen.parts) {
      const id = `${screen.slug}/${part.slug}`;
      if (!part.box) add(`${id}: no box (capture did not find "${part.selector}")`);
      if (part.status === "approved" && part.matches.length === 0 && !part.noMatch) {
        add(`${id}: approved without matches (or a noMatch reason)`);
      }
      for (const st of part.states ?? []) {
        for (const variant of st.variants) {
          if (!stateSourceFile(site.slug, screen, part.slug, st.state, variant, contentDir)) {
            add(
              `${id}: state ${st.state} lists ${variant} but ${screen.slug}.${part.slug}.${st.state}.${variant}.webp is missing`,
            );
          }
        }
        if (st.variants.includes("phone") && !st.boxPhone && !part.boxPhone) {
          add(`${id}: state ${st.state} lists phone but has no phone box`);
        }
      }
      if (part.status === "hidden" && !part.review?.note) {
        add(`${id}: hidden without a review note`);
      }
    }
  }
  return problems;
}
