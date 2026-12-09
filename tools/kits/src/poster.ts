/**
 * Kit posters: `posters/<site>/<part>/{poster.json, <desktop|phone>-<light|dark>.webp}`, captured
 * from the running demo by `proof/posters.ts` and attached to the kit by the sites build.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { KitFrame } from "@cc/core/kit-frame";

const ROOT = path.resolve(import.meta.dirname, "..");
export const POSTERS_DIR = path.join(ROOT, "posters");

export interface PosterFile {
  /** What was photographed (`posterSource`); a different value means the poster is stale. */
  source: string;
  desktop: KitFrame;
  phone: KitFrame;
}

/** The kit's files (their kh1 hash) and its demo page: a change to either needs a new poster. */
export function posterSource(site: string, part: string, kitHash: string | undefined): string {
  const demo = path.join(ROOT, "proof/app/demos", `${site}-${part}.tsx`);
  const text = fs.existsSync(demo) ? fs.readFileSync(demo, "utf8") : "";
  return createHash("sha256").update(`${kitHash}\n${text}`).digest("hex").slice(0, 16);
}
