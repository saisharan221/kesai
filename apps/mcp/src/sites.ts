// Sites on MCP: real product UI, outlined part by part, with the closest installable components.
// Only approved parts of non-archived sites are visible here, exactly like kesai.dev/sites.

import { midSentence, typeLabel } from "@cc/core";
import {
  BUILT_WITH_LABELS,
  type BuiltWithClaim,
  type BuiltWithTag,
  buildPartPrompt,
  copyVerdict,
  type GateOutcome,
  isLegacyPart,
  liveMatches,
  type NoMatch,
  type PartA11y,
  type PartBox,
  type PartDeep,
  type PartKit,
  type PartMatch,
  type PartSource,
  type PartStateCapture,
  type PartVerification,
  type PublishedPartState,
  type ScreenDensity,
  type ScreenMode,
  type ScreenPattern,
  type ScreenSpecs,
  type ScreenTheme,
  type SiteVersion,
  siteCategoryLabel,
} from "@cc/core/sites";
import {
  and,
  asc,
  type Database,
  eq,
  inArray,
  isNotNull,
  or,
  siteParts,
  siteScreens,
  sites,
  withDbClient,
} from "@cc/db";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import {
  CatalogError,
  type CatalogProvider,
  type ComponentRecord,
  kesaiUrls,
  previewAssetUrl,
  typeSlug,
} from "./data.ts";
import { connectionString, dbCacheScope, type Env, type SiteConfig } from "./env.ts";

// ---------------------------------------------------------------------------------------------
// Records and providers

/**
 * Design references come only from teardowns: products self-hosted from source with fictional
 * data. Earlier public-page captures (GitLab, Grafana…) are older, busier UIs that agents copied
 * into messy screens, so find_references and check_design never serve them.
 */
export const REFERENCE_CAPTURE_METHOD = "self-hosted";

export interface SiteRecord {
  slug: string;
  name: string;
  url: string;
  category: string;
  summary: string;
  ossAlternativeTo: string | null;
  builtWith: BuiltWithClaim[];
  /** Sites v2: how it was captured, and for source-traced sites the licence, repo and version. */
  captureMethod?: string;
  licence?: string | null;
  repo?: string | null;
  version?: SiteVersion | null;
  /** Teardowns: the product's DESIGN.md generated from source (inline markdown or a preview key). */
  designMd?: string | null;
}

export interface ScreenRecord {
  id: string;
  slug: string;
  title: string;
  imageLight: string;
  imageDark: string | null;
  sourceUrl: string;
  capturedAt: string;
}

/** A screen in a site detail: plus its size in px and measured specs, when captured. */
export type DetailScreenRecord = ScreenRecord & {
  width?: number | null;
  height?: number | null;
  specs?: ScreenSpecs | null;
};

export interface PartRecord {
  id: string;
  siteSlug: string;
  screenSlug: string;
  slug: string;
  label: string;
  componentType: string;
  builtWith: BuiltWithClaim | null;
  notes: string | null;
  matches: PartMatch[];
  /** Path of the part's own crop on the preview origin (light), when published. */
  crop?: string | null;
  /** The same crop from the dark screenshot, when the site has one. */
  cropDark?: string | null;
  /** Sites v2: source at the pinned commit, captured states, a11y checks, an honest no-match. */
  source?: PartSource | null;
  states?: (PartStateCapture & { crops?: PublishedPartState["crops"] })[];
  /** The stored quality gate result for this part. */
  gate?: GateOutcome | null;
  a11y?: PartA11y | null;
  noMatch?: NoMatch | null;
  /** When and by whom the part was reviewed (the checklist itself stays internal). */
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  /** Where the part sits on its screen (0–1 fractions), for measured sizes. */
  box?: PartBox | null;
  /** Teardowns: the installable kit and its published verification. */
  kit?: PartKit | null;
  verification?: PartVerification | null;
  /** A public capture without source, states or a11y (not a teardown); hidden unless asked. */
  legacy?: boolean;
  /** One plain line: what the part is and where it sits (0008). */
  summary?: string | null;
  /** Deep capture (0009): measured values with source and token, motion, keyboard recordings. */
  deep?: PartDeep | null;
}

/** Legacy per the stored flag, or derived from the record when the flag is absent. */
export function partIsLegacy(p: PartRecord): boolean {
  return p.legacy ?? isLegacyPart(p);
}

/**
 * A site as the teardown tools show it: earlier captures (legacy parts) left out, and the screens
 * only they were on. A site of nothing else is not a teardown: null. The screens still feed
 * find_references, which reads them separately.
 */
export function teardownOf(detail: SiteDetailRecord | null): SiteDetailRecord | null {
  if (!detail) return null;
  const parts = detail.parts.filter((p) => !partIsLegacy(p));
  if (!parts.length) return null;
  const screens = new Set(parts.map((p) => p.screenSlug));
  return { ...detail, parts, screens: detail.screens.filter((s) => screens.has(s.slug)) };
}

/** A whole screen offered as a design reference: approved, with patterns, notes and specs. */
export interface ReferenceRecord {
  site: SiteRecord & { position: number };
  screen: ScreenRecord & {
    patterns: ScreenPattern[];
    mode: ScreenMode | null;
    density: ScreenDensity | null;
    themes: ScreenTheme[];
    why: string[];
    specs: ScreenSpecs | null;
  };
  /** Approved parts on this screen, in order. */
  parts: PartRecord[];
  /** Approved parts with a kit on the product's other screens. */
  kitsElsewhere: PartRecord[];
}

/** Whether the product has a page on kesai.dev/sites: that takes an approved, non-legacy part. */
export function hasTeardownPage(r: Pick<ReferenceRecord, "parts" | "kitsElsewhere">): boolean {
  return [...r.parts, ...r.kitsElsewhere].some((p) => !partIsLegacy(p));
}

export interface SiteDetailRecord {
  site: SiteRecord;
  screens: DetailScreenRecord[];
  parts: PartRecord[];
}

export interface SitesProvider {
  readonly configured: boolean;
  listSites(scope?: "teardowns"): Promise<SiteRecord[]>;
  getSite(slug: string): Promise<SiteDetailRecord | null>;
  /** Approved parts of one type across every live site, with their site. */
  partsOfType(type: string, limit: number): Promise<{ site: SiteRecord; part: PartRecord }[]>;
  /** Every approved reference screen of every live site (a small set: filtered in memory). */
  listReferences(): Promise<ReferenceRecord[]>;
}

export const emptySites: SitesProvider = {
  configured: false,
  listSites: async () => [],
  getSite: async () => null,
  partsOfType: async () => [],
  listReferences: async () => [],
};

function claimOf(p: {
  builtWith: string | null;
  builtWithName: string | null;
  builtWithUrl: string | null;
  builtWithNote: string | null;
}): BuiltWithClaim | null {
  if (!p.builtWith || !p.builtWithName) return null;
  return {
    name: p.builtWithName,
    tag: p.builtWith as BuiltWithTag,
    url: p.builtWithUrl,
    note: p.builtWithNote,
  };
}

function toSite(row: typeof sites.$inferSelect): SiteRecord {
  return {
    slug: row.slug,
    name: row.name,
    url: row.url,
    category: row.category,
    summary: row.summary,
    ossAlternativeTo: row.ossAlternativeTo,
    builtWith: row.builtWith ?? [],
    captureMethod: row.captureMethod,
    licence: row.licence ?? null,
    repo: row.repo ?? null,
    version: row.version ?? null,
    designMd: row.designMd ?? null,
  };
}

function toPart(row: typeof siteParts.$inferSelect, screenSlug: string): PartRecord {
  return {
    id: row.id,
    siteSlug: row.siteSlug,
    screenSlug,
    slug: row.slug,
    label: row.label,
    componentType: row.componentType,
    builtWith: claimOf(row),
    notes: row.notes,
    matches: row.matches ?? [],
    crop: row.crop?.light ?? null,
    cropDark: row.crop?.dark ?? null,
    source: row.source ?? null,
    states: row.states ?? [],
    a11y: row.a11y ?? null,
    noMatch: row.noMatch ?? null,
    reviewedBy: row.review?.by ?? null,
    reviewedAt: row.review?.at ?? null,
    gate: row.gate ?? null,
    box: row.box ?? null,
    kit: row.kit ?? null,
    verification: row.verification ?? null,
    legacy: row.legacy,
    summary: row.summary ?? null,
    deep: row.deep ?? null,
  };
}

const MCP_SITES_CACHE_TTL_MS = 5 * 60_000;
const MCP_SITES_CACHE_MAX = 128;
const mcpSitesCache = new Map<string, { value: unknown; expiresAt: number }>();

export function clearSitesCache(): void {
  mcpSitesCache.clear();
}

async function cachedSiteRead<T>(key: string, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = mcpSitesCache.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }
  if (hit) mcpSitesCache.delete(key);
  const value = await load();
  if (mcpSitesCache.size >= MCP_SITES_CACHE_MAX) {
    const oldest = mcpSitesCache.keys().next().value;
    if (oldest !== undefined) mcpSitesCache.delete(oldest);
  }
  mcpSitesCache.set(key, { value, expiresAt: Date.now() + MCP_SITES_CACHE_TTL_MS });
  return value;
}

export function createDbSites(env: Env | undefined): SitesProvider {
  const conn = connectionString(env);
  if (!conn) return emptySites;
  const scope = dbCacheScope(env);
  const run = async <T>(label: string, fn: (db: Database) => Promise<T>): Promise<T> => {
    try {
      return await withDbClient(conn, fn, { max: 1 });
    } catch (error) {
      console.error(`[mcp] ${label} failed`, error);
      throw new CatalogError(label, error);
    }
  };
  return {
    configured: true,
    listReferences: () =>
      cachedSiteRead(`${scope}:listReferences`, () =>
        run("listReferences", async (db) => {
          const [rows, parts] = await Promise.all([
            db
              .select({ screen: siteScreens, site: sites })
              .from(siteScreens)
              .innerJoin(sites, eq(siteScreens.siteSlug, sites.slug))
              .where(
                and(
                  eq(siteScreens.referenceStatus, "approved"),
                  eq(sites.archived, false),
                  eq(sites.captureMethod, REFERENCE_CAPTURE_METHOD),
                ),
              )
              .orderBy(asc(sites.position), asc(siteScreens.position)),
            db
              .select({ part: siteParts, screenSlug: siteScreens.slug })
              .from(siteParts)
              .innerJoin(siteScreens, eq(siteParts.screenId, siteScreens.id))
              .where(
                and(
                  eq(siteParts.status, "approved"),
                  or(eq(siteScreens.referenceStatus, "approved"), isNotNull(siteParts.kit)),
                ),
              )
              .orderBy(asc(siteParts.position)),
          ]);
          if (!rows.length) return [];
          const partsByScreen = new Map<string, PartRecord[]>();
          const kitsBySite = new Map<string, PartRecord[]>();
          const add = (map: Map<string, PartRecord[]>, key: string, part: PartRecord) => {
            const list = map.get(key);
            if (list) list.push(part);
            else map.set(key, [part]);
          };
          for (const r of parts) {
            const mapped = toPart(r.part, r.screenSlug);
            add(partsByScreen, r.part.screenId, mapped);
            if (mapped.kit) add(kitsBySite, mapped.siteSlug, mapped);
          }
          return rows.map(({ screen, site }) => ({
            site: { ...toSite(site), position: site.position },
            screen: {
              id: screen.id,
              slug: screen.slug,
              title: screen.title,
              imageLight: screen.imageLight,
              imageDark: screen.imageDark,
              sourceUrl: screen.sourceUrl,
              capturedAt: screen.capturedAt.toISOString(),
              patterns: screen.patterns ?? [],
              mode: screen.mode ?? null,
              density: screen.density ?? null,
              themes: screen.themes ?? [],
              why: screen.why ?? [],
              specs: screen.specs ?? null,
            },
            parts: partsByScreen.get(screen.id) ?? [],
            kitsElsewhere: (kitsBySite.get(site.slug) ?? []).filter(
              (p) => p.screenSlug !== screen.slug,
            ),
          }));
        }),
      ),
    listSites: (filter) =>
      cachedSiteRead(`${scope}:listSites:${filter ?? "all"}`, () =>
        run("listSites", async (db) =>
          (
            await db
              .select()
              .from(sites)
              .where(
                and(
                  eq(sites.archived, false),
                  filter === "teardowns"
                    ? inArray(
                        sites.slug,
                        db
                          .select({ slug: siteParts.siteSlug })
                          .from(siteParts)
                          .where(
                            and(eq(siteParts.status, "approved"), eq(siteParts.legacy, false)),
                          ),
                      )
                    : undefined,
                ),
              )
              .orderBy(asc(sites.position), asc(sites.name))
          ).map(toSite),
        ),
      ),
    getSite: (slug) =>
      cachedSiteRead(`${scope}:getSite:${slug}`, () =>
        run("getSite", async (db) => {
          const [site] = await db
            .select()
            .from(sites)
            .where(and(eq(sites.slug, slug), eq(sites.archived, false)))
            .limit(1);
          if (!site) return null;
          const [screens, parts] = await Promise.all([
            db
              .select()
              .from(siteScreens)
              .where(eq(siteScreens.siteSlug, slug))
              .orderBy(asc(siteScreens.position)),
            db
              .select({ part: siteParts, screenSlug: siteScreens.slug })
              .from(siteParts)
              .innerJoin(siteScreens, eq(siteParts.screenId, siteScreens.id))
              .where(and(eq(siteParts.siteSlug, slug), eq(siteParts.status, "approved")))
              .orderBy(asc(siteScreens.position), asc(siteParts.position)),
          ]);
          return {
            site: toSite(site),
            screens: screens.map((s) => ({
              id: s.id,
              slug: s.slug,
              title: s.title,
              imageLight: s.imageLight,
              imageDark: s.imageDark,
              sourceUrl: s.sourceUrl,
              capturedAt: s.capturedAt.toISOString(),
              width: s.width ?? null,
              height: s.height ?? null,
              specs: s.specs ?? null,
            })),
            parts: parts.map((r) => toPart(r.part, r.screenSlug)),
          };
        }),
      ),
    partsOfType: (type, limit) =>
      cachedSiteRead(`${scope}:partsOfType:${type}:${limit}`, () =>
        run("partsOfType", async (db) => {
          const rows = await db
            .select({ part: siteParts, screenSlug: siteScreens.slug, site: sites })
            .from(siteParts)
            .innerJoin(siteScreens, eq(siteParts.screenId, siteScreens.id))
            .innerJoin(sites, eq(siteParts.siteSlug, sites.slug))
            .where(
              and(
                eq(siteParts.componentType, type),
                eq(siteParts.status, "approved"),
                eq(sites.archived, false),
              ),
            )
            .orderBy(asc(sites.position), asc(siteScreens.position), asc(siteParts.position))
            .limit(limit);
          return rows.map((r) => ({ site: toSite(r.site), part: toPart(r.part, r.screenSlug) }));
        }),
      ),
  };
}

export interface MemorySitesData {
  sites: (SiteRecord & { archived?: boolean; position?: number })[];
  screens: (ScreenRecord & {
    siteSlug: string;
    reference?: Omit<ReferenceRecord["screen"], keyof ScreenRecord> & {
      status: "draft" | "approved" | "hidden";
    };
  })[];
  parts: (PartRecord & { status: "draft" | "approved" | "hidden" })[];
}

/** In-memory provider with the same visibility rules (tests, local experiments). */
export function createMemorySites(data: MemorySitesData): SitesProvider {
  const live = data.sites.filter((s) => !s.archived);
  const visible = (p: MemorySitesData["parts"][number]) =>
    p.status === "approved" && live.some((s) => s.slug === p.siteSlug);
  const strip = ({ status: _status, ...p }: MemorySitesData["parts"][number]): PartRecord => p;
  const site = (s: MemorySitesData["sites"][number]): SiteRecord => {
    const { archived: _archived, position: _position, ...rest } = s;
    return rest;
  };
  const screenOnly = ({
    siteSlug: _siteSlug,
    reference: _reference,
    ...rest
  }: MemorySitesData["screens"][number]): ScreenRecord => rest;
  return {
    configured: true,
    listReferences: async () =>
      live
        .map((s, i) => ({ s, i }))
        .sort((a, b) => (a.s.position ?? a.i) - (b.s.position ?? b.i))
        .flatMap(({ s, i }) =>
          data.screens.flatMap((screen) => {
            if (screen.siteSlug !== s.slug || screen.reference?.status !== "approved") return [];
            if (s.captureMethod !== REFERENCE_CAPTURE_METHOD) return [];
            const { status: _status, ...reference } = screen.reference;
            return [
              {
                site: { ...site(s), position: s.position ?? i },
                screen: { ...screenOnly(screen), ...reference },
                parts: data.parts
                  .filter(
                    (p) => p.siteSlug === s.slug && p.screenSlug === screen.slug && visible(p),
                  )
                  .map(strip),
                kitsElsewhere: data.parts
                  .filter(
                    (p) =>
                      p.siteSlug === s.slug && p.screenSlug !== screen.slug && p.kit && visible(p),
                  )
                  .map(strip),
              },
            ];
          }),
        ),
    listSites: async (filter) =>
      live
        .filter(
          (s) =>
            filter !== "teardowns" ||
            data.parts.some((p) => p.siteSlug === s.slug && visible(p) && !partIsLegacy(p)),
        )
        .map(site),
    getSite: async (slug) => {
      const found = live.find((s) => s.slug === slug);
      if (!found) return null;
      return {
        site: site(found),
        screens: data.screens.filter((s) => s.siteSlug === slug).map(screenOnly),
        parts: data.parts.filter((p) => p.siteSlug === slug && visible(p)).map(strip),
      };
    },
    partsOfType: async (type, limit) =>
      data.parts
        .filter((p) => p.componentType === type && visible(p))
        .slice(0, limit)
        .flatMap((p) => {
          const s = live.find((x) => x.slug === p.siteSlug);
          return s ? [{ site: site(s), part: strip(p) }] : [];
        }),
  };
}

// ---------------------------------------------------------------------------------------------
// Views

export function partUrl(
  siteUrl: string,
  part: Pick<PartRecord, "siteSlug" | "screenSlug" | "slug">,
) {
  return `${siteUrl.replace(/\/+$/, "")}/sites/${encodeURIComponent(part.siteSlug)}?part=${encodeURIComponent(`${part.screenSlug}/${part.slug}`)}`;
}

function claimView(claim: BuiltWithClaim | null) {
  return claim
    ? {
        name: claim.name,
        evidence: BUILT_WITH_LABELS[claim.tag],
        source: claim.url,
        note: claim.note,
      }
    : null;
}

/** The product's own licence, repo and version, with whether its code may be copied. */
export function sourceView(owner: SiteRecord) {
  if (!owner.licence && !owner.repo) return null;
  const verdict = copyVerdict(owner.licence);
  return {
    captureMethod: owner.captureMethod ?? "public",
    licence: owner.licence ?? null,
    repo: owner.repo ?? null,
    version: owner.version ?? null,
    canCopyIntoClosedSource: verdict.canCopyIntoClosedSource,
    copyNote: verdict.reason,
  };
}

function matchView(m: PartMatch, c: ComponentRecord, site: SiteConfig) {
  return {
    id: c.id,
    title: c.title,
    library: c.library,
    licence: c.licence,
    installCmd: c.installCmd,
    similarity: Math.round(m.score * 100) / 100,
    /** Reviewed grade (exact, close, adapt) and diff; null for unreviewed suggestions. */
    grade: m.grade ?? null,
    diff: m.diff ?? null,
    previewUrl: previewAssetUrl(site.previewOrigin, c.previewPath),
    imageLight: previewAssetUrl(site.previewOrigin, c.cardLight ?? c.thumbLight),
    imageDark: previewAssetUrl(site.previewOrigin, c.cardDark ?? c.thumbDark),
    kesaiUrl: kesaiUrls(site.siteUrl).component(c.lib, c.item),
  };
}

export async function resolveMatches(
  part: PartRecord,
  catalog: CatalogProvider,
  site: SiteConfig,
  max = 3,
) {
  if (part.noMatch) return [];
  const records = await Promise.all(
    liveMatches(part.matches, () => true, max + 3).map(async (m) => ({
      m,
      c: await catalog.getComponent(m.id),
    })),
  );
  const found = new Map(records.flatMap(({ m, c }) => (c ? [[m.id, { m, c }] as const] : [])));
  return liveMatches(part.matches, (id) => found.has(id), max).flatMap((m) => {
    const hit = found.get(m.id);
    return hit ? [matchView(m, hit.c, site)] : [];
  });
}

export async function partView(
  part: PartRecord,
  owner: SiteRecord,
  catalog: CatalogProvider,
  site: SiteConfig,
) {
  const matches = await resolveMatches(part, catalog, site);
  const url = partUrl(site.siteUrl, part);
  return {
    id: part.id,
    site: owner.name,
    label: part.label,
    componentType: part.componentType,
    image: part.crop ? previewAssetUrl(site.previewOrigin, part.crop) : null,
    builtWith: claimView(part.builtWith),
    style: part.notes,
    source: part.source ?? null,
    states: (part.states ?? []).map(({ crops, box: _box, boxPhone: _boxPhone, ...st }) => ({
      ...st,
      images: Object.fromEntries(
        Object.entries(crops ?? {}).flatMap(([variant, c]) =>
          c ? [[variant, previewAssetUrl(site.previewOrigin, c.key)]] : [],
        ),
      ) as Partial<Record<"light" | "dark" | "phone", string>>,
    })),
    gate: part.gate ? { pass: part.gate.pass, failures: part.gate.failures } : null,
    a11y: part.a11y ?? null,
    noMatch: part.noMatch ?? null,
    reviewed: part.reviewedBy ? { by: part.reviewedBy, at: part.reviewedAt ?? null } : null,
    licence: sourceView(owner),
    matches,
    prompt: buildPartPrompt({
      site: owner.name,
      siteUrl: owner.url,
      label: part.label,
      componentType: part.componentType,
      notes: part.notes,
      builtWith: part.builtWith,
      matches: matches.map((m) => ({
        library: m.library,
        title: m.title,
        install: m.installCmd,
        licence: m.licence,
        grade: m.grade,
        diff: m.diff,
      })),
      kesaiUrl: url,
      licence: owner.licence ?? null,
      version: owner.version ?? null,
      source: part.source ?? null,
      states: part.states?.map(({ crops: _crops, ...st }) => st) ?? null,
      noMatch: part.noMatch ?? null,
    }),
    kesaiUrl: url,
  };
}

// ---------------------------------------------------------------------------------------------
// Tools

export const SITE_TOOL_NAMES = ["get_site", "find_components_like"] as const;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true } as const;
const NOT_CONFIGURED =
  "The Kesai database is not configured on this server (dbConfigured: false), so there are no sites.";

export const siteSlugSchema = z
  .string()
  .min(1)
  .max(60)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use a lowercase site slug returned by get_site without arguments.",
  );

export function ok(
  markdown: string,
  data: Record<string, unknown>,
  configured: boolean,
): CallToolResult {
  const payload = configured ? data : { ...data, dbConfigured: false, note: NOT_CONFIGURED };
  const text = configured ? markdown : `${markdown}\n\n> ${NOT_CONFIGURED}`;
  return {
    content: [
      { type: "text", text },
      { type: "text", text: JSON.stringify(payload) },
    ],
    structuredContent: payload,
  };
}

export function fail(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

export function guard<A>(fn: (args: A) => Promise<CallToolResult>) {
  return async (args: A): Promise<CallToolResult> => {
    try {
      return await fn(args);
    } catch (error) {
      return fail(error instanceof Error ? error.message : "Unexpected error.");
    }
  };
}

function matchLine(m: {
  library: string;
  title: string;
  installCmd: string | null;
  id: string;
  grade?: string | null;
  diff?: { missing: string[] } | null;
  imageLight?: string | null;
  imageDark?: string | null;
}) {
  const grade = m.grade ? ` · **${m.grade}**` : "";
  const missing = m.diff?.missing.length ? ` · lacks: ${m.diff.missing.join("; ")}` : "";
  const imgs = [
    m.imageLight ? `[img](${m.imageLight})` : null,
    m.imageDark ? `[dark](${m.imageDark})` : null,
  ]
    .filter(Boolean)
    .join(" ");
  return `  - ${m.library} ${m.title} (\`${m.id}\`)${m.installCmd ? ` · \`${m.installCmd}\`` : ""}${imgs ? ` · ${imgs}` : ""}${grade}${missing}`;
}

function licenceLine(l: NonNullable<ReturnType<typeof sourceView>>) {
  return `Source: ${l.repo ?? "not linked"}${l.version ? ` @ ${l.version.tag} (${l.version.commit.slice(0, 7)})` : ""} · ${l.licence ?? "licence not stated"} · ${l.canCopyIntoClosedSource ? "may be copied with attribution" : "do not copy into closed source"}`;
}

function sourceLine(v: { source: PartSource | null; noMatch: NoMatch | null }) {
  return [
    v.source ? `  Source: \`${v.source.component}\` · ${v.source.url}` : null,
    v.noMatch ? `  No installable match: ${v.noMatch.reason}` : null,
  ];
}

/** Find a part by `<screen>/<part>`, by part slug, or by a words-in-label search. */
export function findPart(parts: readonly PartRecord[], query: string): PartRecord | undefined {
  const q = query.trim().toLowerCase();
  return (
    parts.find((p) => `${p.screenSlug}/${p.slug}` === q) ??
    parts.find((p) => p.slug === q) ??
    parts.find((p) => p.label.toLowerCase() === q) ??
    parts.find((p) => q.split(/\s+/).every((w) => p.label.toLowerCase().includes(w)))
  );
}

const MAX_SITE_HINT_SLUGS = 30;
const NO_TEARDOWNS =
  "No site teardowns are published yet. Use find_references for screens or compare_components for installable components.";

async function unknownSiteMessage(provider: SitesProvider, slug: string): Promise<string> {
  let available: SiteRecord[];
  try {
    available = await provider.listSites("teardowns");
  } catch {
    return `No site \`${slug}\` on Kesai. Call get_site without a slug to list sites.`;
  }
  if (available.length === 0) {
    return `No site \`${slug}\` on Kesai. ${NO_TEARDOWNS}`;
  }
  const shown = available
    .slice(0, MAX_SITE_HINT_SLUGS)
    .map((s) => `\`${s.slug}\``)
    .join(", ");
  const overflow =
    available.length > MAX_SITE_HINT_SLUGS
      ? ` (+${available.length - MAX_SITE_HINT_SLUGS} more)`
      : "";
  return `No site \`${slug}\` on Kesai. Available sites: ${shown}${overflow}. Call get_site without a slug for summaries.`;
}

export function registerSiteTools(
  server: McpServer,
  deps: { sites: SitesProvider; catalog: CatalogProvider; site: SiteConfig },
): void {
  const { sites: provider, catalog, site } = deps;

  server.registerTool(
    "get_site",
    {
      title: "Get site teardown",
      description:
        "Real product UI broken into parts (Kesai Sites): a product's public screens, each outlined part with its component type, what the product builds it with (Confirmed / Likely / Own design, always with a source) and the closest installable components. Omit `slug` first to list published teardowns. For screen references use find_references.",
      inputSchema: {
        slug: siteSlugSchema
          .optional()
          .describe("A published slug from get_site without arguments."),
      },
      annotations: { title: "Get site teardown", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      if (!args.slug) {
        const list = (await provider.listSites("teardowns")).map((s) => ({
          slug: s.slug,
          name: s.name,
          category: siteCategoryLabel(s.category),
          summary: s.summary,
          ossAlternativeTo: s.ossAlternativeTo,
          kesaiUrl: `${site.siteUrl}/sites/${s.slug}`,
        }));
        if (!list.length && provider.configured) return ok(NO_TEARDOWNS, { sites: list }, true);
        const md = [
          `${list.length} site teardown${list.length === 1 ? "" : "s"} on Kesai:`,
          ...list.map((s) => `- **${s.name}** (\`${s.slug}\`) · ${s.category} · ${s.kesaiUrl}`),
        ].join("\n");
        return ok(md, { sites: list }, provider.configured);
      }
      const detail = teardownOf(await provider.getSite(args.slug));
      if (!detail) {
        if (!provider.configured)
          return ok(`No site \`${args.slug}\`.`, { slug: args.slug }, false);
        return fail(await unknownSiteMessage(provider, args.slug));
      }
      const parts = await Promise.all(
        detail.parts.map((p) => partView(p, detail.site, catalog, site)),
      );
      const data = {
        slug: detail.site.slug,
        name: detail.site.name,
        url: detail.site.url,
        category: siteCategoryLabel(detail.site.category),
        summary: detail.site.summary,
        ossAlternativeTo: detail.site.ossAlternativeTo,
        builtWith: detail.site.builtWith.map(claimView),
        /** Licence, repo, pinned version and whether its code may be copied (v2 sites only). */
        source: sourceView(detail.site),
        screens: detail.screens.map((s) => ({
          slug: s.slug,
          title: s.title,
          image: previewAssetUrl(site.previewOrigin, s.imageLight),
          imageDark: previewAssetUrl(site.previewOrigin, s.imageDark),
          sourceUrl: s.sourceUrl,
          capturedAt: s.capturedAt,
        })),
        parts: parts.map(({ prompt: _prompt, ...p }) => p),
        kesaiUrl: `${site.siteUrl}/sites/${detail.site.slug}`,
        credit: `Screenshots of ${detail.site.name} (${detail.site.url}), cropped and credited. Use them for reference only.`,
      };
      const md = [
        `**${data.name}** — ${data.summary} (${data.kesaiUrl})`,
        data.builtWith.length
          ? `Built with: ${data.builtWith.map((b) => `${b?.name} (${b?.evidence})`).join(", ")}`
          : null,
        data.source ? licenceLine(data.source) : null,
        "",
        ...parts.flatMap((p) => [
          `- **${p.label}** · ${typeLabel(p.componentType)}${p.builtWith ? ` · ${p.builtWith.name} (${p.builtWith.evidence})` : ""}`,
          ...sourceLine(p),
          ...p.matches.map(matchLine),
        ]),
      ]
        .filter((l) => l !== null)
        .join("\n");
      return ok(md, data, provider.configured);
    }),
  );

  server.registerTool(
    "find_components_like",
    {
      title: "Find components like a real product's UI",
      description:
        "The closest installable components to a part of a real product: give `site` + `part`, or just a component `type` to see where real products use it. Returns matches with install commands and licences, the product's own implementation with evidence, and a ready prompt to build it.",
      inputSchema: {
        site: siteSlugSchema
          .optional()
          .describe("A published slug from get_site without arguments."),
        part: z
          .string()
          .min(1)
          .max(80)
          .optional()
          .describe("Part of that site: `<screen>/<part>`, a part slug, or words from its label."),
        type: z
          .string()
          .min(1)
          .max(64)
          .optional()
          .describe("Component type slug, e.g. `date-picker`, `data-table`."),
        limit: z.number().int().min(1).max(10).default(5),
      },
      annotations: { title: "Find components like", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      if (args.site) {
        const detail = teardownOf(await provider.getSite(args.site));
        if (!detail) {
          if (!provider.configured)
            return ok(`No site \`${args.site}\`.`, { site: args.site }, false);
          return fail(await unknownSiteMessage(provider, args.site));
        }
        const type = args.type ? typeSlug(args.type) : undefined;
        const visibleParts = detail.parts;
        let parts = type ? visibleParts.filter((p) => p.componentType === type) : visibleParts;
        if (args.part) {
          const found = findPart(parts, args.part);
          if (!found) {
            return fail(
              `No part "${args.part}" on ${detail.site.name}. Parts: ${visibleParts.map((p) => `${p.screenSlug}/${p.slug} (${p.label})`).join(", ") || "none yet"}.`,
            );
          }
          parts = [found];
        }
        const views = await Promise.all(
          parts.slice(0, args.limit).map((p) => partView(p, detail.site, catalog, site)),
        );
        const md = views
          .flatMap((v) => [
            `**${v.label}** in ${v.site} · ${typeLabel(v.componentType)} (${v.kesaiUrl})`,
            v.builtWith
              ? `Built with ${v.builtWith.name} — ${v.builtWith.evidence}${v.builtWith.source ? ` (${v.builtWith.source})` : ""}`
              : null,
            v.licence ? licenceLine(v.licence) : null,
            ...sourceLine(v),
            v.states.length ? `States: ${v.states.map((s) => s.state).join(", ")}` : null,
            ...(v.noMatch
              ? []
              : v.matches.length
                ? ["Closest components:", ...v.matches.map(matchLine)]
                : ["No matching previews yet."]),
            "",
            "Prompt:",
            "```",
            v.prompt,
            "```",
            "",
          ])
          .filter((l) => l !== null)
          .join("\n");
        return ok(
          md || `${detail.site.name} has no approved parts yet.`,
          { parts: views },
          provider.configured,
        );
      }
      if (!args.type) return fail("Give `site` (optionally with `part`), or a component `type`.");
      const type = typeSlug(args.type);
      if (!type) return fail("type must be a component type slug, e.g. `date-picker`.");
      const found = (await provider.partsOfType(type, 50))
        .filter(({ part }) => !partIsLegacy(part))
        .slice(0, args.limit);
      const views = await Promise.all(
        found.map(({ site: s, part }) => partView(part, s, catalog, site)),
      );
      const md = views.length
        ? [
            `${typeLabel(type)} in real products:`,
            ...views.flatMap((v) => [
              `- **${v.site}: ${v.label}** · ${v.kesaiUrl}`,
              ...v.matches.map(matchLine),
            ]),
          ].join("\n")
        : `No site part of type \`${type}\` yet. Use compare_components to compare ${midSentence(typeLabel(type))} components directly.`;
      return ok(md, { type, parts: views }, provider.configured);
    }),
  );
}
