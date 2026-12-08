/**
 * Upsert passing previews from `dist/manifest.json` into `app.previews`.
 *
 *   bun run sync-db             upsert (idempotent: ON CONFLICT (id) DO UPDATE)
 *   bun run sync-db --dry-run   map and validate the manifest without touching the database
 *   bun run sync-db --allow-shrink   accept a manifest that would leave far fewer previews
 *
 * Refuses a manifest with no passing previews, and one that passes less than half of what the
 * database already has (the December 4 build passed 0 of 3620 because of a bridge bug; syncing
 * it would have left `/sites` with no matches). Fix the build, or pass --allow-shrink.
 * Rows whose library is not in `app.libraries` are skipped (foreign key), with a warning.
 */
import fs from "node:fs";
import path from "node:path";
import { getServerEnv } from "@cc/config";
import type { ContentBox, PreviewFrame, PreviewTone } from "@cc/core/types";
import {
  and,
  eq,
  inArray,
  items,
  libraries,
  type NewPreview,
  not,
  previews,
  sql,
  withDbClient,
} from "@cc/db";
import {
  type ManifestSidecars,
  manifestToPreviews,
  type PreviewManifest,
  sanitizeInstallCmd,
} from "./manifest.ts";
import { DIST_DIR, hasFlag, MANIFEST_PATH } from "./paths.ts";

const BATCH = 200;

/** Every column except the primary key is refreshed on conflict. */
const UPDATE_COLUMNS = [
  "librarySlug",
  "itemName",
  "title",
  "description",
  "componentType",
  "role",
  "adapter",
  "previewPath",
  "thumbLight",
  "thumbDark",
  "thumbPhone",
  "cardLight",
  "cardDark",
  "heightDesktop",
  "heightPhone",
  "sizeTotalGzipKb",
  "sizeIncrementalGzipKb",
  "facts",
  "credit",
  "tone",
  "frame",
  "installCmd",
  "sourceFile",
  "autoOpen",
] as const satisfies readonly (keyof NewPreview)[];

const readJson = <T>(file: string): T | undefined =>
  fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as T) : undefined;

export function readManifest(file = MANIFEST_PATH): PreviewManifest {
  const manifest = readJson<PreviewManifest>(file);
  if (!manifest?.libraries) throw new Error(`No preview manifest at ${file}`);
  return manifest;
}

const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/;

/** Sidecars come from the untrusted build job: keep only well-formed boxes inside the capture. */
function safeBox(v: unknown): ContentBox | undefined {
  if (!v || typeof v !== "object") return undefined;
  const { x, y, w, h } = v as Record<string, unknown>;
  const ok = (n: unknown, max: number): n is number =>
    typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max;
  return ok(x, 1024) && ok(y, 4000) && ok(w, 1024) && ok(h, 4000) && w > 0 && h > 0
    ? { x, y, w, h }
    : undefined;
}

export function safeFrames(raw: unknown): Record<string, PreviewFrame> {
  const out: Record<string, PreviewFrame> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const closed = safeBox((v as PreviewFrame).closed);
    const open = safeBox((v as PreviewFrame).open);
    if (closed || open) out[name] = { ...(closed ? { closed } : {}), ...(open ? { open } : {}) };
  }
  return out;
}

/** Read `tones.json` / `open.json` / `frames.json` sidecars for every library in the manifest. */
export function readSidecars(manifest: PreviewManifest, distDir = DIST_DIR): ManifestSidecars {
  const tones: NonNullable<ManifestSidecars["tones"]> = {};
  const open: NonNullable<ManifestSidecars["open"]> = {};
  const frames: NonNullable<ManifestSidecars["frames"]> = {};
  if (!fs.existsSync(distDir)) return { tones, open, frames };
  const rootReal = fs.realpathSync(distDir);
  const rootPrefix = rootReal.endsWith(path.sep) ? rootReal : `${rootReal}${path.sep}`;
  const readContained = <T>(file: string): T | undefined => {
    if (!fs.existsSync(file)) return undefined;
    const lstat = fs.lstatSync(file);
    if (lstat.isSymbolicLink() || !lstat.isFile()) return undefined;
    const real = fs.realpathSync(file);
    if (!real.startsWith(rootPrefix)) return undefined;
    return readJson<T>(real);
  };
  for (const slug of Object.keys(manifest.libraries)) {
    if (!SAFE_SLUG.test(slug)) continue;
    const t = readContained<Record<string, PreviewTone>>(path.join(distDir, slug, "tones.json"));
    const o = readContained<Record<string, { height: number } | null>>(
      path.join(distDir, slug, "open.json"),
    );
    const f = safeFrames(readContained<unknown>(path.join(distDir, slug, "frames.json")));
    if (t) tones[slug] = t;
    if (o) open[slug] = o;
    if (Object.keys(f).length) frames[slug] = f;
  }
  return { tones, open, frames };
}

/** Slugs whose build completed cleanly (`status === "ok"`), safe to reconcile stale items for. */
export function completeLibrarySlugs(manifest: PreviewManifest): string[] {
  return Object.entries(manifest.libraries)
    .filter(([slug, lib]) => SAFE_SLUG.test(slug) && lib.status === "ok")
    .map(([slug]) => slug);
}

/** Below this share of the current previews, a sync is refused without --allow-shrink. */
export const SHRINK_FLOOR = 0.5;

/** Why a manifest must not be synced, or null when it is safe. */
export function refuseManifest(
  manifest: Pick<PreviewManifest, "totals">,
  passing: number,
  existing: number,
  allowShrink = false,
): string | null {
  const failed = manifest.totals?.failed ?? 0;
  if (passing === 0) {
    return `Refusing to sync: the manifest has no passing previews (${failed} failed). The build is broken; app.previews is left as it is.`;
  }
  if (!allowShrink && existing > 0 && passing < existing * SHRINK_FLOOR) {
    return `Refusing to sync: ${passing} passing previews against ${existing} in app.previews (${failed} failed in the build). Fix the build, or pass --allow-shrink.`;
  }
  return null;
}

async function sync(
  databaseUrl: string,
  manifest: PreviewManifest,
  rows: NewPreview[],
  allowShrink = false,
) {
  return withDbClient(
    databaseUrl,
    async (db) => {
      const [current] = await db.select({ n: sql<number>`count(*)::int` }).from(previews);
      const refusal = refuseManifest(manifest, rows.length, current?.n ?? 0, allowShrink);
      if (refusal) throw new Error(refusal);
      const completeSlugs = completeLibrarySlugs(manifest);
      const slugs = [...new Set([...rows.map((r) => r.librarySlug), ...completeSlugs])];
      const knownLibs = slugs.length
        ? await db
            .select({
              slug: libraries.slug,
              name: libraries.name,
              author: libraries.author,
              licence: libraries.licence,
              homepage: libraries.homepage,
              repo: libraries.repo,
            })
            .from(libraries)
            .where(inArray(libraries.slug, slugs))
        : [];
      const libBySlug = new Map(knownLibs.map((l) => [l.slug, l]));
      const known = new Set(libBySlug.keys());
      const missing = slugs.filter((s) => !known.has(s));
      if (missing.length) {
        console.warn(
          `[sync-db] skipping ${missing.length} libraries not in app.libraries: ${missing.join(", ")}`,
        );
      }
      const rowIds = rows.filter((r) => known.has(r.librarySlug)).map((r) => r.id);
      const trustedInstallById = new Map<string, string | null>();
      for (let i = 0; i < rowIds.length; i += BATCH) {
        const chunk = rowIds.slice(i, i + BATCH);
        const itemRows = await db
          .select({ id: items.id, installCmd: items.installCmd })
          .from(items)
          .where(inArray(items.id, chunk));
        for (const it of itemRows) trustedInstallById.set(it.id, it.installCmd);
      }
      // Re-ground attribution and install commands from trusted Postgres metadata (Job 1) so
      // untrusted third-party build scripts in Job 2 cannot spoof credit URLs or shell commands.
      const valid = rows
        .filter((r) => known.has(r.librarySlug))
        .map((row) => {
          const trustedLib = libBySlug.get(row.librarySlug);
          const trustedInstall = sanitizeInstallCmd(trustedInstallById.get(row.id));
          return {
            ...row,
            credit: trustedLib
              ? {
                  library: trustedLib.name,
                  author: trustedLib.author,
                  licence: trustedLib.licence ?? row.credit?.licence ?? "Not stated",
                  sourceUrl: trustedLib.homepage,
                  repo: trustedLib.repo,
                }
              : row.credit,
            installCmd: trustedInstall ?? sanitizeInstallCmd(row.installCmd),
          };
        });
      const byLib = new Map<string, NewPreview[]>();
      for (const row of valid) {
        const list = byLib.get(row.librarySlug) ?? [];
        list.push(row);
        byLib.set(row.librarySlug, list);
      }
      const reconcileSet = new Set(completeSlugs.filter((s) => known.has(s)));
      const set = Object.fromEntries(
        UPDATE_COLUMNS.map((key) => [key, sql.raw(`excluded."${previews[key].name}"`)]),
      );

      let deleted = 0;
      for (const slug of new Set([...byLib.keys(), ...reconcileSet])) {
        const libRows = byLib.get(slug) ?? [];
        await db.transaction(async (tx) => {
          for (let i = 0; i < libRows.length; i += BATCH) {
            await tx
              .insert(previews)
              .values(libRows.slice(i, i + BATCH))
              .onConflictDoUpdate({ target: previews.id, set });
          }
          // Only remove stale rows when this library completed cleanly (`status === "ok"`).
          // Failed, skipped, or out-of-scope libraries keep their previously passing previews.
          if (reconcileSet.has(slug)) {
            const keepIds = libRows.map((r) => r.id);
            const condition = keepIds.length
              ? and(eq(previews.librarySlug, slug), not(inArray(previews.id, keepIds)))
              : eq(previews.librarySlug, slug);
            const removed = await tx
              .delete(previews)
              .where(condition)
              .returning({ id: previews.id });
            deleted += removed.length;
          }
        });
      }
      return { upserted: valid.length, deleted, skipped: rows.length - valid.length };
    },
    { max: 1 },
  );
}

async function main() {
  const dryRun = hasFlag(process.argv, "dry-run");
  const manifest = readManifest();
  const rows = manifestToPreviews(manifest, readSidecars(manifest));
  const libs = new Set(rows.map((r) => r.librarySlug)).size;
  console.log(`[sync-db] ${rows.length} passing previews across ${libs} libraries`);
  // Without a database the shrink check cannot run, but an empty manifest is never valid.
  const empty = refuseManifest(manifest, rows.length, 0);
  if (empty) throw new Error(empty);
  if (dryRun) {
    if (rows[0]) console.log(JSON.stringify(rows[0], null, 2));
    console.log("[sync-db] dry run: database not touched");
    return;
  }
  const env = getServerEnv();
  const databaseUrl = env.DATABASE_URL ?? env.DIRECT_DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL (or DIRECT_DATABASE_URL) is not set");
  const result = await sync(databaseUrl, manifest, rows, hasFlag(process.argv, "allow-shrink"));
  console.log(
    `[sync-db] upserted ${result.upserted}, deleted ${result.deleted}, skipped ${result.skipped}`,
  );
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
