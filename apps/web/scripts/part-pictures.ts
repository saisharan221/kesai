/**
 * The picture on the top sheet of the home page's "Then it installs the code": the real part, cut
 * out of its poster (tools/kits/posters). Run it after that poster changes:
 *
 *   bun run apps/web/scripts/part-pictures.ts
 *
 * Writes public/media/home/part-<theme>.webp.
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const sharp = createRequire(`${root}tools/sites/package.json`)("sharp");

/** The part's box in the poster, without its border. */
const BOX = { left: 19, top: 18, width: 1498, height: 699 };

for (const theme of ["dark", "light"]) {
  const file = `${root}apps/web/public/media/home/part-${theme}.webp`;
  const { size } = await sharp(`${root}tools/kits/posters/calcom/booker/desktop-${theme}.webp`)
    .extract(BOX)
    .webp({ quality: 86, smartSubsample: true })
    .toFile(file);
  console.log(`part-${theme}.webp ${(size / 1024).toFixed(0)} KB`);
}
