// Dev only: /sites from a local bundle when there's no database. The bundle is what Session A's
// `bun run build-sites` writes to tools/sites/dist (rows.json and content-hashed images), read
// through the same row → view mapping the database path uses, so the page shows real captures
// exactly as they would publish. Vite resolves the lazy globs below at dev time; in a production
// build `import.meta.env.DEV` is false, the branches fold to `{}` and nothing here ships.
//
// Two differences from production, both visible on the page:
// - Draft parts are shown (production serves approved parts only). Their stored gate fails until
//   a reviewer signs them off, so the page says "in review" and /sites lists them under
//   "Earlier captures".
// - Matches resolve against the database catalogue when one is configured (DATABASE_URL), as in
//   production; only without a database do they fall back to LOCAL_PREVIEWS, a small copy of
//   live catalogue entries.
// - KIT_FIXTURES fills what a row lacks (kit, verification, placeholder renders, summary), field
//   by field, until D, E and A's records land.
import { KIT_FIXTURES } from "./sites.kits.fixture.ts";
import { LOCAL_PREVIEWS } from "./sites.local-previews.ts";
import {
  type AssetUrl,
  catalogEntries,
  type GalleryPartRow,
  galleryOf,
  galleryPartsOf,
  type MatchEntry,
  type PartRow,
  type ScreenRow,
  type SitePage,
  type SiteRow,
  type SitesGallery,
  sitePageOf,
} from "./sites.server.ts";
import type { KitRenderRow } from "./teardown.ts";

export const LOCAL_ON: boolean = Boolean(import.meta.env?.DEV);

interface Bundle {
  sites: SiteRow[];
  screens: ScreenRow[];
  parts: PartRow[];
}

const ROWS: Record<string, () => Promise<unknown>> = import.meta.env?.DEV
  ? import.meta.glob("../../../../tools/sites/dist/rows.json", { import: "default" })
  : {};
const IMAGES: Record<string, () => Promise<unknown>> = import.meta.env?.DEV
  ? import.meta.glob("../../../../tools/sites/dist/sites/**/*.{webp,png}", {
      query: "?url",
      import: "default",
    })
  : {};
/** E's kit renders, one per state and variant, cropped to the part's box. */
const RENDERS: Record<string, () => Promise<unknown>> = import.meta.env?.DEV
  ? import.meta.glob("../../../../tools/verify/results/*/*/kit-*.webp", {
      query: "?url",
      import: "default",
    })
  : {};
const RESULTS = "../../../../tools/verify/results/";
/** A's deep-capture evidence per part, and the keyboard recordings it points at. */
const EVIDENCE: Record<string, () => Promise<unknown>> = import.meta.env?.DEV
  ? import.meta.glob("../../../../tools/sites/content/*/evidence/*.json", { import: "default" })
  : {};
const RECORDINGS: Record<string, () => Promise<unknown>> = import.meta.env?.DEV
  ? import.meta.glob("../../../../tools/sites/content/*/recordings/*.webm", {
      query: "?url",
      import: "default",
    })
  : {};
const CONTENT_DIR = "../../../../tools/sites/content/";
const EVIDENCE_FILE = /^([a-z0-9-]+)\/evidence\/([a-z0-9-]+)\.json$/;
const RENDER_FILE = /^([a-z0-9-]+)\/([a-z0-9-]+)\/kit-([a-z]+)-([a-z]+)\.webp$/;
/** The reviewed site JSON, for what the rows don't carry yet (a self-hosted screen's route). */
const CONTENT: Record<string, () => Promise<unknown>> = import.meta.env?.DEV
  ? import.meta.glob("../../../../tools/sites/content/*/site.json", { import: "default" })
  : {};

const DIST = "../../../../tools/sites/dist/";
const SHOWN = new Set(["approved", "draft"]);
const BY_ID: ReadonlyMap<string, MatchEntry> = new Map(LOCAL_PREVIEWS.map((e) => [e.id, e]));

let loaded: Promise<{
  bundle: Bundle;
  asset: AssetUrl;
  routes: Map<string, string>;
  byId: ReadonlyMap<string, MatchEntry>;
}> | null = null;

async function load() {
  loaded ??= (async () => {
    const read = Object.values(ROWS)[0];
    const raw = (read ? await read() : null) as Record<string, unknown[]> | null;
    const urls = new Map<string, string>();
    await Promise.all(
      Object.entries(IMAGES).map(async ([file, url]) => {
        urls.set(file.slice(DIST.length), String(await url()));
      }),
    );
    // `<site>/<part>` → its renders, keyed `verify:<path>` so they resolve through `asset`.
    const renders = new Map<string, KitRenderRow[]>();
    await Promise.all(
      Object.entries(RENDERS).map(async ([file, url]) => {
        const rel = file.slice(RESULTS.length);
        const m = RENDER_FILE.exec(rel);
        if (!m) return;
        const [, site, part, state, variant] = m;
        urls.set(`verify:${rel}`, String(await url()));
        const list = renders.get(`${site}/${part}`) ?? [];
        list.push({
          state: state as KitRenderRow["state"],
          variant: variant as KitRenderRow["variant"],
          key: `verify:${rel}`,
        });
        renders.set(`${site}/${part}`, list);
      }),
    );
    // Recordings resolve as `evidence:<site>/recordings/<file>`; evidence attaches by part.
    await Promise.all(
      Object.entries(RECORDINGS).map(async ([file, url]) => {
        const rel = file.slice(CONTENT_DIR.length);
        urls.set(`evidence:${rel}`, String(await url()));
      }),
    );
    const evidence = new Map<string, unknown>();
    await Promise.all(
      Object.entries(EVIDENCE).map(async ([file, read]) => {
        const m = EVIDENCE_FILE.exec(file.slice(CONTENT_DIR.length));
        if (m) evidence.set(`${m[1]}/${m[2]}`, await read());
      }),
    );
    const routes = new Map<string, string>();
    for (const read of Object.values(CONTENT)) {
      const site = (await read()) as {
        slug: string;
        screens?: { slug: string; route?: string }[];
      };
      for (const s of site.screens ?? []) {
        if (s.route) routes.set(`${site.slug}/${s.slug}`, s.route);
      }
    }
    const date = (v: unknown) => new Date(typeof v === "string" ? v : 0);
    const bundle: Bundle = {
      sites: (raw?.sites ?? []).map((s) => {
        const row = s as SiteRow;
        return { ...row, updatedAt: date(row.updatedAt) };
      }),
      screens: (raw?.screens ?? []).map((s) => {
        const row = s as ScreenRow;
        return { ...row, capturedAt: date(row.capturedAt) };
      }),
      // Kits and verification come from D and E; until a row carries them, use the fixture.
      // E's renders attach whenever they exist on disk.
      parts: ((raw?.parts ?? []) as PartRow[])
        .filter((p) => SHOWN.has(p.status))
        .map((p) => {
          // The fixture fills only what the row lacks: real kits (D), verification (E) and
          // summaries (A) win field by field as they land.
          const f = KIT_FIXTURES[p.id];
          if (!f) return p;
          return {
            ...p,
            kit: p.kit ?? f.kit,
            verification: p.verification ?? f.verification,
            kitRenders: p.verification ? undefined : f.kitRenders,
            summary: p.summary ?? f.summary ?? null,
          };
        })
        .map((p) => {
          const real = renders.get(`${p.siteSlug}/${p.slug}`);
          const ev = evidence.get(`${p.siteSlug}/${p.slug}`);
          return { ...p, ...(real ? { kitRenders: real } : {}), ...(ev ? { evidence: ev } : {}) };
        }),
    };
    const asset: AssetUrl = (key) => (key ? (urls.get(key) ?? "") : "");
    const ids = [...new Set(bundle.parts.flatMap((p) => (p.matches ?? []).map((m) => m.id)))];
    // Only a missing or unreadable database falls back to the local copies. A reachable one with
    // none of these ids is a real gap (an un-ingested catalogue), so say so instead of hiding it.
    const fromDb = await catalogEntries(ids);
    if (fromDb && fromDb.size === 0 && ids.length) {
      console.warn("[sites.local] the database catalogue has none of these match ids:", ids);
    }
    const byId = fromDb ?? BY_ID;
    return { bundle, asset, routes, byId };
  })();
  return loaded;
}

function partRows(bundle: Bundle, slug?: string): { part: PartRow; screen: ScreenRow }[] {
  const screens = new Map(bundle.screens.map((s) => [s.id, s]));
  return bundle.parts.flatMap((part) => {
    const screen = screens.get(part.screenId);
    return screen && (!slug || part.siteSlug === slug) ? [{ part, screen }] : [];
  });
}

export async function localGallery(): Promise<SitesGallery> {
  const { bundle, asset, byId } = await load();
  const live = bundle.sites.filter((s) => !s.archived);
  const bySlug = new Map(live.map((s) => [s.slug, s]));
  const rows: GalleryPartRow[] = partRows(bundle).flatMap(({ part, screen }) => {
    const site = bySlug.get(part.siteSlug);
    return site
      ? [
          {
            part,
            screen: screen.slug,
            siteName: site.name,
            siteLogo: site.logo,
            captureMethod: site.captureMethod,
            licence: site.licence,
            repo: site.repo,
            version: site.version,
            seed: site.seed,
            gate: site.gate,
          },
        ]
      : [];
  });
  const counts = new Map<string, number>();
  for (const { part } of rows) {
    counts.set(part.siteSlug, (counts.get(part.siteSlug) ?? 0) + (part.states?.length ?? 0));
  }
  return galleryOf(live, galleryPartsOf(rows, byId, asset), bundle.screens, counts, asset);
}

export async function localDesignMd(slug: string): Promise<string | null> {
  const { bundle } = await load();
  return bundle.sites.find((s) => s.slug === slug && !s.archived)?.designMd ?? null;
}

export async function localSitePage(slug: string): Promise<SitePage | null> {
  const { bundle, asset, routes, byId } = await load();
  const site = bundle.sites.find((s) => s.slug === slug && !s.archived);
  if (!site) return null;
  const screens = bundle.screens
    .filter((s) => s.siteSlug === slug)
    .sort((a, b) => a.position - b.position)
    .map((s) => ({ ...s, route: routes.get(`${slug}/${s.slug}`) ?? null }));
  const parts = partRows(bundle, slug)
    .sort((a, b) => a.screen.position - b.screen.position || a.part.position - b.part.position)
    .map(({ part, screen }) => ({ part, screen: screen.slug }));
  const more = (await localGallery()).sites.filter((s) => s.slug !== slug);
  return sitePageOf(site, screens, parts, byId, more, asset);
}
