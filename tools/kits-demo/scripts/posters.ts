/**
 * Pictures of the landing page's screens, shown until the running screen has loaded (and instead
 * of it on phones, until someone taps). Run it after a scene or one of its kits changes:
 *
 *   bun run build && bun run posters            every picture
 *   bun run posters analytics brand-osprey      only these
 *
 * Writes apps/web/public/media/stage/<name>-<theme>.webp, and -phone.webp for narrow screens.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { BRANDS } from "../src/scenes/brands";
import { STAGE_SCENES } from "../src/scenes/names";

const DIST = path.resolve(import.meta.dir, "../dist");
const OUT = path.resolve(import.meta.dir, "../../../apps/web/public/media/stage");

interface Size {
  width: number;
  height: number;
  /** Pixels per point. */
  scale: number;
}
interface Shot {
  name: string;
  query: string;
  /** The screen's box on the page (apps/web/src/styles/home.css), wide and on a phone. */
  wide: Size;
  phone: Size;
  /** Drawn straight on the page, so the picture has no background either. */
  clear?: boolean;
}

const SHOTS: Shot[] = [
  ...STAGE_SCENES.map((scene) => ({
    name: scene,
    query: `scene=${scene}`,
    wide: { width: 1088, height: 640, scale: 2 },
    phone: { width: 358, height: 520, scale: 2.5 },
  })),
  ...BRANDS.map(({ id }) => ({
    name: `brand-${id}`,
    query: `scene=brand&brand=${id}`,
    wide: { width: 576, height: 632, scale: 2 },
    phone: { width: 336, height: 576, scale: 2.5 },
  })),
  {
    name: "board",
    query: "scene=board&flush",
    wide: { width: 1720, height: 480, scale: 1.5 },
    phone: { width: 370, height: 480, scale: 2.5 },
    clear: true,
  },
];

if (!fs.existsSync(path.join(DIST, "index.html"))) throw new Error("run `bun run build` first");
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch(req) {
    const { pathname } = new URL(req.url);
    const file = path.join(DIST, pathname.replace(/^\/demo\/?/, "") || "index.html");
    return file.startsWith(DIST) && fs.existsSync(file)
      ? new Response(Bun.file(file))
      : new Response("Not found", { status: 404 });
  },
});

const asked = process.argv.slice(2);
const shots = asked.length ? SHOTS.filter((s) => asked.includes(s.name)) : SHOTS;
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let total = 0;
try {
  for (const shot of shots) {
    for (const [suffix, size] of [["", shot.wide] as const, ["-phone", shot.phone] as const]) {
      const page = await browser.newPage({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: size.scale,
        reducedMotion: "reduce",
      });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      for (const theme of ["dark", "light"]) {
        await page.goto(`${server.url}demo/?${shot.query}&theme=${theme}`);
        await page.waitForSelector("[data-take]", { state: "attached" });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1200);
        const file = path.join(OUT, `${shot.name}-${theme}${suffix}.webp`);
        const picture = await page.screenshot({ omitBackground: shot.clear });
        await sharp(picture).webp({ quality: 82, effort: 6 }).toFile(file);
        const bytes = fs.statSync(file).size;
        total += bytes;
        console.log(`${path.basename(file)} ${Math.round(bytes / 1024)} KB`);
      }
      if (errors.length) throw new Error(`${shot.name}: ${errors.join("; ")}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.stop(true);
}
console.log(`${Math.round(total / 1024)} KB in all`);
