/**
 * Which kit a run measured: its `kh1` hash (`@cc/core/kit-hash`, the recipe the sites gate
 * recomputes), from the kit record's `files[]` and the item folder, as build-sites does it.
 *
 * The page under test may serve another copy of the kit (a demo built from another checkout), so
 * the hash of what its registry serves is compared too: a run is only tied to the repo's kit when
 * both agree.
 */
import fs from "node:fs";
import path from "node:path";
import { kitHash, kitHashFromDir } from "@cc/core/kit-hash";
import { VERIFY_DIR } from "./data.ts";

const KITS = path.resolve(VERIFY_DIR, "..", "kits");

interface KitRecord {
  files: string[];
  registryUrl?: string;
  registryPath?: string;
}

function record(site: string, part: string, kitsDir: string): KitRecord | null {
  const file = path.join(kitsDir, "records", site, `${part}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as KitRecord) : null;
}

/** The repo kit's hash; null when there is no kit record or a file is missing. */
export function repoKitHash(site: string, part: string, kitsDir = KITS): string | null {
  const r = record(site, part, kitsDir);
  if (!r) return null;
  return kitHashFromDir(r.files, path.join(kitsDir, "items", site, part));
}

/**
 * The hash of the kit a registry serves (a shadcn registry item: `files[]` with `path` and
 * `content`), keyed by the record's install paths, matched by basename. Null when it can't be
 * fetched or doesn't hold every file.
 */
export async function servedKitHash(
  site: string,
  part: string,
  registryUrl: string,
  kitsDir = KITS,
): Promise<string | null> {
  const r = record(site, part, kitsDir);
  if (!r) return null;
  try {
    const res = await fetch(registryUrl);
    if (!res.ok) return null;
    const item = (await res.json()) as { files?: { path: string; content?: string }[] };
    const byName = new Map((item.files ?? []).map((f) => [path.basename(f.path), f.content]));
    const files = [];
    for (const target of r.files) {
      const content = byName.get(path.basename(target));
      if (content === undefined) return null;
      files.push({ path: target, bytes: new TextEncoder().encode(content) });
    }
    return kitHash(files);
  } catch {
    return null;
  }
}

/** The registry item for the part on the page's origin (`<origin>/r/<site>/<part>.json`). */
export function registryFor(site: string, part: string, pageUrl: string, kitsDir = KITS) {
  const r = record(site, part, kitsDir);
  const rel = r?.registryPath ?? `r/${site}/${part}.json`;
  return new URL(rel, new URL(pageUrl).origin).toString();
}
