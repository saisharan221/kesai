/**
 * Lists the library marks that would vanish on the tile behind them, so the site can turn the tile
 * around there. Reads the marks `logos.ts` made and writes apps/web/src/content/mark-tones.ts; run
 * it after new marks are uploaded.
 *
 * Usage:
 *   bun run mark-tones
 */
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { getServerEnv } from "@cc/config";
import { isNotNull, libraries, withDbClient } from "@cc/db";
import sharp from "sharp";
import { databaseUrl, makeLogger } from "./lib/cli.ts";
import { vanishingMark } from "./lib/icons.ts";
import { getBinary, limiter } from "./lib/net.ts";

const OUT = fileURLToPath(new URL("../../../apps/web/src/content/mark-tones.ts", import.meta.url));
const log = makeLogger("mark-tones");
const url = databaseUrl();
if (!url) throw new Error("[mark-tones] DATABASE_URL or DIRECT_DATABASE_URL is required.");

const marks = await withDbClient(url, (db) =>
  db
    .select({ slug: libraries.slug, logo: libraries.logoUrl })
    .from(libraries)
    .where(isNotNull(libraries.logoUrl)),
);
const found: Record<"black" | "white", string[]> = { black: [], white: [] };
const limit = limiter(8);
await Promise.all(
  marks.map(({ slug, logo }) =>
    limit(async () => {
      const png = await getBinary(new URL(logo ?? "", getServerEnv().PREVIEW_ORIGIN).href);
      if (!png) return log(`no mark for ${slug}`);
      const tone = vanishingMark(await sharp(png).resize(64, 64).ensureAlpha().raw().toBuffer());
      if (tone) found[tone].push(slug);
    }),
  ),
);

const list = (slugs: string[]) =>
  slugs
    .sort()
    .map((s) => `  ${JSON.stringify(s)},\n`)
    .join("");
fs.writeFileSync(
  OUT,
  `// Library marks drawn on nothing that would vanish on the tile behind them: black ones in the dark
// theme, white ones in the light. Written by tools/registry/src/mark-tones.ts.
export const BLACK_MARKS: ReadonlySet<string> = new Set([
${list(found.black)}]);

export const WHITE_MARKS: ReadonlySet<string> = new Set([
${list(found.white)}]);
`,
);
log(`${marks.length} marks: ${found.black.length} black, ${found.white.length} white`);
