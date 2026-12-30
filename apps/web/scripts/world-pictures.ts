/**
 * Makes the pictures the home page's landscape is drawn with (src/components/home/world), in
 * public/media/home: the real screens on it, cut from the captures in tools/sites/content, small and
 * all in one (screens-<theme>.webp), and the three the page looks at closely on their own
 * (studied-<id>-<theme>.webp). Then what the camera sees of it (opening-<theme>.webp, island-<id>-
 * <theme>.webp, and a phone's -phone.webp), for phones, without WebGL and for people who asked for
 * less motion. Run it again after a study or the landscape has changed:
 *
 *   bun run apps/web/scripts/world-pictures.ts [screens] [views]
 */
import { readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { STUDIES } from "../src/components/home/studies.ts";
import { ATLAS, SCREEN, SCREENS } from "../src/components/home/world/places.ts";
import type { Still } from "../src/components/home/world/world.ts";

const from = createRequire(new URL("../../../tools/sites/package.json", import.meta.url));
const { chromium } = from("playwright") as typeof import("playwright");
const sharp = from("sharp") as typeof import("sharp").default;
const OUT = fileURLToPath(new URL("../public/media/home/", import.meta.url));
const THEMES = ["dark", "light"] as const;
const only = process.argv.slice(2);
const wanted = (part: string) => only.length === 0 || only.includes(part);
const kb = (file: string) => `${Math.round(statSync(file).size / 1024)} KB`;

/** A site's icon the capture could not load: the page's own ground goes over the broken picture. */
const MENDED: Partial<Record<string, readonly [number, number, number, number]>> = {
  "umami/overview": [277, 80, 28, 28],
};

/** A capture of the library, and how many pixels it has for each of the screen's. */
async function captured(name: string, theme: (typeof THEMES)[number]) {
  const file = fileURLToPath(
    new URL(`../../../tools/sites/content/${name}.${theme}.webp`, import.meta.url),
  );
  const { width = SCREEN.w } = await sharp(file).metadata();
  const has = width / SCREEN.w;
  const px = (n: number) => Math.round(n * has);
  let whole = sharp(file).removeAlpha();
  const hole = MENDED[name];
  if (hole) {
    const [x, y, w, h] = hole;
    const ground = await sharp(file)
      .extract({ left: px(x + w + 60), top: px(y - 14), width: 1, height: 1 })
      .removeAlpha()
      .raw()
      .toBuffer();
    const background = { r: ground[0] ?? 0, g: ground[1] ?? 0, b: ground[2] ?? 0 };
    const patch = { create: { width: px(w), height: px(h), channels: 3 as const, background } };
    whole = sharp(
      await whole
        .composite([{ input: patch, left: px(x), top: px(y) }])
        .png()
        .toBuffer(),
    );
  }
  return { has, whole, px };
}

// ---------- The screens ----------
/** The three on their own have this many pixels for each of the screen's. */
const DENSITY = 1.5;

if (wanted("screens")) {
  for (const theme of THEMES) {
    for (const s of STUDIES) {
      const { has, whole, px } = await captured(`${s.id}/${s.capture}`, theme);
      const { x, y, w, h } = s.part;
      let part = whole.extract({ left: px(x), top: px(y), width: px(w), height: px(h) }).resize({
        width: SCREEN.w * DENSITY,
        height: SCREEN.h * DENSITY,
        fit: "fill",
        kernel: "lanczos3",
      });
      // Enlarged captures lose their edge; this gives it back.
      if (has * (w / SCREEN.w) < DENSITY) part = part.sharpen({ sigma: 1, m1: 1.1, m2: 2.2 });
      const file = `${OUT}studied-${s.id}-${theme}.webp`;
      await part.webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(file);
      console.log(file.slice(OUT.length), kb(file));
    }
    const { across, w, h, gap } = ATLAS;
    const cells = await Promise.all(
      SCREENS.map(async ({ capture }, i) => {
        const study = STUDIES.find((s) => `${s.id}/${s.capture}` === capture && i < STUDIES.length);
        const { whole, px } = await captured(capture, theme);
        const { x, y, w: pw, h: ph } = study?.part ?? { x: 0, y: 0, ...SCREEN };
        const input = await whole
          .extract({ left: px(x), top: px(y), width: px(pw), height: px(ph) })
          .resize({ width: w, height: h, fit: "fill", kernel: "lanczos3" })
          // Around each one its own edge goes on, so a neighbour never shows through.
          .extend({
            top: gap / 2,
            bottom: gap / 2,
            left: gap / 2,
            right: gap / 2,
            extendWith: "copy",
          })
          .png()
          .toBuffer();
        return {
          input,
          left: (i % across) * (w + gap),
          top: Math.floor(i / across) * (h + gap),
        };
      }),
    );
    const file = `${OUT}screens-${theme}.webp`;
    await sharp({
      create: {
        width: across * (w + gap),
        height: Math.ceil(SCREENS.length / across) * (h + gap),
        channels: 3,
        background: "#000",
      },
    })
      .composite(cells)
      .webp({ quality: 62, effort: 6, smartSubsample: true })
      .toFile(file);
    console.log(file.slice(OUT.length), kb(file));
  }
}

// ---------- What the camera sees of it ----------
interface View {
  file: string;
  /** How large it is on the page (px), and its pixels for each of the page's. */
  w: number;
  h: number;
  ratio: number;
  quality: number;
  still: Pick<Still, "view" | "fade" | "edge" | "shore" | "high">;
  /** Where the app on the first screen begins, and where a study lies: left, top, width, height. */
  app: readonly [number, number, number, number];
  stage: readonly [number, number, number, number];
}

const FIRST: readonly View[] = [
  {
    // Beside the words and behind the app, as a large screen shows it: centred, like the page.
    file: "opening",
    ...{ w: 1920, h: 1420, ratio: 1.25, quality: 62 },
    // It ends in the page by its mask (world.css): a fade in the picture would come out in bands.
    still: { view: "high", fade: [0.001, 0.001], shore: 9000 },
    app: [352, 534, 1216, 720],
    stage: [832, 1600, 816, 768],
  },
  {
    // Above the words, for a phone.
    file: "opening-phone",
    ...{ w: 720, h: 300, ratio: 2, quality: 66 },
    still: {
      view: "high",
      fade: [0.001, 40],
      edge: [1500, 60, -1 / 200],
      shore: 9000,
      high: { x: 360, y: 120, ahead: 1000, right: 330, tilt: 0.82, away: 3000 },
    },
    app: [0, 300, 720, 100],
    stage: [0, 400, 720, 100],
  },
];

/** A study: the whole section, and for a phone what the lens lies on, through a hole in the page. */
const CLOSER = (id: string): readonly View[] => [
  {
    file: `island-${id}`,
    ...{ w: 1600, h: 1040, ratio: 1.2, quality: 70 },
    still: { view: "study", fade: [90, 1], shore: 912 },
    app: [192, -500, 1216, 10],
    stage: [672, 96, 816, 768],
  },
  {
    file: `island-${id}-phone`,
    ...{ w: 430, h: 554, ratio: 2.2, quality: 68 },
    still: { view: "lens", fade: [0.001, 0.001], edge: [900, -38, 1 / 240], shore: 484 },
    app: [0, 0, 430, 10],
    stage: [-105, 284, 640, 0],
  },
];

if (wanted("views")) {
  const built = await Bun.build({
    entrypoints: [fileURLToPath(new URL("../src/components/home/world/world.ts", import.meta.url))],
    target: "browser",
    define: { "import.meta.env.DEV": "true" },
  });
  const script = await built.outputs[0]?.text();
  if (!script) throw new Error("world.ts did not build");
  const tokens = readFileSync(
    new URL("../../../packages/ui/src/tokens.css", import.meta.url),
    "utf8",
  );
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
  try {
    const page = await browser.newPage({ viewport: { width: 2000, height: 1500 } });
    page.on("console", (m) => m.type() === "error" && console.error(m.text()));
    await page.route("http://world.local/**", (route) => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (name.endsWith(".js"))
        return route.fulfill({ contentType: "text/javascript", body: script });
      if (name.endsWith(".webp"))
        return route.fulfill({ contentType: "image/webp", body: readFileSync(OUT + name) });
      const body = `<!doctype html><style>${tokens}</style><body style="background: var(--bg)">`;
      return route.fulfill({ contentType: "text/html", body });
    });
    await page.goto("http://world.local/");
    for (const theme of THEMES) {
      const views = [
        ...FIRST.map((view) => ({ view, at: 0 })),
        ...STUDIES.flatMap((s, at) => CLOSER(s.id).map((view) => ({ view, at }))),
      ];
      for (const { view, at } of views) {
        const url = await page.evaluate(
          async ({ view: v, at, theme }) => {
            document.documentElement.dataset.theme = theme;
            const place = (el: HTMLElement, [x, y, w, h]: readonly number[]) => {
              el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
              return el;
            };
            const make = () => document.createElement("div");
            const whole = place(make(), [0, 0, v.w, v.h]);
            const [app, stage] = [place(make(), v.app), place(make(), v.stage)];
            const canvas = document.createElement("canvas");
            canvas.style.cssText = "display:block;width:100%";
            whole.append(canvas, app, stage);
            document.body.style.margin = "0";
            document.body.replaceChildren(whole);
            const { startWorld } = await import("http://world.local/world.js" as string);
            await new Promise<void>((onReady, fail) => {
              const still = { ...v.still, ratio: v.ratio, media: "http://world.local/" };
              if (!startWorld(canvas, { page: whole, app, stage, at, still, onReady }))
                fail("WebGL2 did not start");
            });
            // On the page's own ground: seeing through it would cost most of the picture's size.
            const flat = document.createElement("canvas");
            flat.width = canvas.width;
            flat.height = canvas.height;
            const ink = flat.getContext("2d");
            if (!ink) throw new Error("no canvas");
            ink.fillStyle = getComputedStyle(document.body).backgroundColor;
            ink.fillRect(0, 0, flat.width, flat.height);
            ink.drawImage(canvas, 0, 0);
            return flat.toDataURL("image/png");
          },
          { view, at, theme },
        );
        const file = `${OUT}${view.file.replace(/(-phone)?$/, `-${theme}$1`)}.webp`;
        await sharp(Buffer.from(url.split(",")[1] ?? "", "base64"))
          .removeAlpha()
          .webp({ quality: view.quality, effort: 6, smartSubsample: true })
          .toFile(file);
        console.log(file.slice(OUT.length), kb(file));
      }
    }
  } finally {
    await browser.close();
  }
}
