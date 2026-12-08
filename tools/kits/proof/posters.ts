/**
 * Capture each kit's poster from the built proof app, exactly as the web page frames it: the demo
 * runs inside an iframe, reports where it drew the part, and the same maths (@cc/core/kit-frame)
 * picks the shown area. Desktop runs at the captured screen's size, phone at the page's column.
 *
 *   bun run proof:posters [--origin http://localhost:3421] [--only umami,calcom/booker]
 *
 * Needs the demo served (build-proof.sh, then `bun run serve --demo <dir>/dist`).
 */
import fs from "node:fs";
import path from "node:path";
import {
  KIT_PHONE_VIEWPORT_H,
  KIT_PHONE_VIEWPORT_MAX_W,
  KIT_PHONE_WIDTH,
  type KitFrame,
  type KitMode,
  type KitRect,
  kitFrame,
} from "@cc/core/kit-frame";
import { type Browser, chromium } from "playwright";
import sharp from "sharp";
import { RECORDS_DIR } from "../src/build.ts";
import { loadKits } from "../src/manifest.ts";
import { POSTERS_DIR, posterSource } from "../src/poster.ts";

const flag = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const origin = flag("origin") ?? "http://localhost:3421";
const only = flag("only")?.split(",");
const CONTENT = path.resolve(import.meta.dirname, "../../sites/content");
/** Device pixels per CSS px: crisp on retina, small enough for git. */
const DPR: Record<KitMode, number> = { desktop: 1.5, phone: 2 };

function screenOf(site: string, part: string): { width: number; height: number } {
  const json = JSON.parse(fs.readFileSync(path.join(CONTENT, site, "site.json"), "utf8")) as {
    screens: { width: number; height: number; parts: { slug: string }[] }[];
  };
  const screen = json.screens.find((s) => s.parts.some((p) => p.slug === part));
  if (!screen) throw new Error(`${site}/${part}: no such part in tools/sites/content`);
  return screen;
}

/** The demo in a frame, until its reported rect has held still for a second. */
async function open(
  browser: Browser,
  id: string,
  theme: "light" | "dark",
  mode: KitMode,
  viewport: { width: number; height: number },
) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: DPR[mode],
    colorScheme: theme,
    reducedMotion: "reduce",
  });
  const src = `${origin}/demo/?part=${id}&theme=${theme}&embed`;
  await page.setContent(`<body style="margin:0"><script>
    window.rect = null; window.at = 0;
    addEventListener("message", (e) => {
      if (e.data?.source === "kesai-kit" && e.data.ready) { window.rect = e.data.rect; window.at = Date.now(); }
    });
  </script><!-- Sandboxed like the page's frame: that decides whether the demo may take focus. --><iframe sandbox="allow-scripts allow-same-origin allow-forms" src="${src}" style="display:block;border:0;width:${viewport.width}px;height:${viewport.height}px"></iframe></body>`);
  await page.waitForFunction("window.rect && Date.now() - window.at > 1200", undefined, {
    timeout: 20_000,
  });
  const rect = (await page.evaluate("window.rect")) as KitRect;
  return { page, rect };
}

async function capture(browser: Browser, site: string, part: string, mode: KitMode) {
  const id = `${site}/${part}`;
  const screen = screenOf(site, part);
  let viewport =
    mode === "desktop"
      ? { width: screen.width, height: screen.height }
      : { width: KIT_PHONE_WIDTH, height: KIT_PHONE_VIEWPORT_H };
  let frame: KitFrame | null = null;
  const files: Partial<Record<"light" | "dark", Buffer>> = {};
  for (const theme of ["light", "dark"] as const) {
    let shot = await open(browser, id, theme, mode, viewport);
    // A part wider than the phone column gets a viewport that holds it, scaled down to fit.
    const { rect } = shot;
    if (mode === "phone" && theme === "light" && rect.x + rect.w > viewport.width + 1) {
      const width = Math.min(
        KIT_PHONE_VIEWPORT_MAX_W,
        Math.ceil(rect.x + rect.w + Math.min(Math.max(rect.x, 0), 16)),
      );
      await shot.page.close();
      viewport = { ...viewport, width };
      shot = await open(browser, id, theme, mode, viewport);
    }
    frame ??= kitFrame(shot.rect, { vw: viewport.width, vh: viewport.height }, mode);
    const png = await shot.page.screenshot({
      clip: { x: frame.x, y: frame.y, width: frame.w, height: frame.h },
      caret: "hide",
    });
    // No more pixels than the widest it is ever drawn needs.
    files[theme] = await sharp(png)
      .resize({ width: Math.round(frame.width * DPR[mode]), withoutEnlargement: true })
      .webp({ quality: 78, effort: 6 })
      .toBuffer();
    await shot.page.close();
  }
  return { frame: frame as KitFrame, files: files as Record<"light" | "dark", Buffer> };
}

const kits = loadKits()
  .map((k) => ({ site: k.manifest.site, part: k.manifest.part }))
  .filter(({ site, part }) => !only || only.includes(site) || only.includes(`${site}/${part}`));
const browser = await chromium.launch();
const failed: string[] = [];
const queue = [...kits];
try {
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let k = queue.shift(); k; k = queue.shift()) {
        const { site, part } = k;
        try {
          const desktop = await capture(browser, site, part, "desktop");
          const phone = await capture(browser, site, part, "phone");
          const dir = path.join(POSTERS_DIR, site, part);
          fs.mkdirSync(dir, { recursive: true });
          for (const [mode, shot] of Object.entries({ desktop, phone })) {
            for (const [theme, data] of Object.entries(shot.files)) {
              fs.writeFileSync(path.join(dir, `${mode}-${theme}.webp`), data);
            }
          }
          const record = JSON.parse(
            fs.readFileSync(path.join(RECORDS_DIR, site, `${part}.json`), "utf8"),
          ) as { hash: string };
          const poster = {
            source: posterSource(site, part, record.hash),
            desktop: desktop.frame,
            phone: phone.frame,
          };
          fs.writeFileSync(path.join(dir, "poster.json"), `${JSON.stringify(poster, null, 2)}\n`);
          console.log(`posters/${site}/${part}`);
        } catch (error) {
          failed.push(`${site}/${part}: ${String(error).split("\n")[0]}`);
        }
      }
    }),
  );
} finally {
  await browser.close();
}
if (failed.length) {
  console.error(`failed:\n${failed.join("\n")}`);
  process.exit(1);
}
