/**
 * Which parts the public may see: those a person approved in the site content
 * (`tools/sites/content/<site>/site.json`, `status: "approved"`), on a site that is not archived.
 * The registry and the hosted demos both use this, so a draft is never installable or framed.
 */
import fs from "node:fs";
import path from "node:path";

export const CONTENT_DIR = path.resolve(import.meta.dir, "../../sites/content");

interface SiteFile {
  slug: string;
  archived?: boolean;
  screens: { parts: { slug: string; status?: string }[] }[];
}

/** `<site>/<part>` of every approved part. */
export function publicParts(dir = CONTENT_DIR): Set<string> {
  const out = new Set<string>();
  if (!fs.existsSync(dir)) return out;
  for (const slug of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, slug, "site.json");
    if (!fs.existsSync(file)) continue;
    const site = JSON.parse(fs.readFileSync(file, "utf8")) as SiteFile;
    if (site.archived) continue;
    for (const screen of site.screens) {
      for (const part of screen.parts) {
        if (part.status === "approved") out.add(`${slug}/${part.slug}`);
      }
    }
  }
  return out;
}
