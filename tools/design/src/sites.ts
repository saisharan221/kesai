// The pictures on kesai.dev/design: each site in a run before and after Kesai, photographed top to
// bottom at desktop and phone width, unretouched.
//   bun run sites <runDir> <site>...   (<runDir>/<site>/{before,after}/index.html)
//     → apps/web/public/media/design/sites/<site>-<arm>{,-phone}.webp
import { mkdirSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { VIEWPORTS } from "./render.ts";

const ROOT = resolve(import.meta.dir, "../../..");
const MEDIA = resolve(ROOT, "apps/web/public/media/design/sites");
/** The tallest slice of a page worth shipping, in CSS px. */
const TALLEST = 6000;

const [dir, ...ids] = process.argv.slice(2);
if (!dir || !ids.length) throw new Error("usage: bun run sites <runDir> <site>...");
const run = resolve(dir);
mkdirSync(MEDIA, { recursive: true });

// Over HTTP, because file:// blocks workers and module scripts a real host would run.
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  async fetch(req) {
    const path = resolve(run, `.${decodeURIComponent(new URL(req.url).pathname)}`);
    if (!path.startsWith(run + sep)) return new Response(null, { status: 404 });
    const file = Bun.file(path);
    return (await file.exists()) ? new Response(file) : new Response(null, { status: 404 });
  },
});
const url = (id: string, arm: string) => `http://127.0.0.1:${server.port}/${id}/${arm}/index.html`;

const browser = await chromium.launch();
const shoot = async (id: string, arm: string, view: "desktop" | "phone") => {
  const page = await browser.newPage({
    viewport: VIEWPORTS[view],
    deviceScaleFactor: view === "phone" ? 2 : 1,
    colorScheme: "light",
  });
  await page.goto(url(id, arm));
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Slowly and without smooth scrolling, so everything that fades in on scroll has done so.
    for (let y = 0; y < document.documentElement.scrollHeight; y += 200) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 120));
    }
    scrollTo({ top: 0, behavior: "instant" });
  });
  // Some pages redraw themselves every few seconds and fade the new parts in. Finish every fade as it
  // starts, so none is caught half blank. Playwright's `animations: "disabled"` leaves them blank.
  await page.evaluate(() => {
    const settle = () => {
      for (const a of document.getAnimations())
        if (Number.isFinite(Number(a.effect?.getComputedTiming().endTime))) a.finish();
      requestAnimationFrame(settle);
    };
    settle();
  });
  await page.waitForTimeout(900);
  const { width } = VIEWPORTS[view];
  const full = await page.evaluate(() => document.documentElement.scrollHeight);
  const height = Math.min(full, TALLEST);
  const png = await page.screenshot({
    fullPage: true,
    clip: { x: 0, y: 0, width, height },
  });
  const name = `${id}-${arm}${view === "phone" ? "-phone" : ""}.webp`;
  await sharp(png).webp({ quality: 80 }).toFile(join(MEDIA, name));
  await page.close();
  console.log(name, full);
};

for (const id of ids)
  await Promise.all(
    ["before", "after"].flatMap((arm) => [shoot(id, arm, "desktop"), shoot(id, arm, "phone")]),
  );
await browser.close();
server.stop();
