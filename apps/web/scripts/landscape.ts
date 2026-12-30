/**
 * A camera for the home page's landscape (src/components/home/world). It takes the still pictures of
 * it: those on the page (world-pictures.ts) and the one on the share card (generate-og.mjs). It needs
 * Bun, which bundles the landscape for the browser.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright";
import type { Still } from "../src/components/home/world/world.ts";

export interface View {
  /** How large the picture is on its page (px), and its pixels for each of the page's. */
  w: number;
  h: number;
  ratio: number;
  still: Pick<Still, "view" | "fade" | "edge" | "shore" | "high">;
  /** Where the app on the first screen begins, and where a study lies: left, top, width, height. */
  app: readonly [number, number, number, number];
  stage: readonly [number, number, number, number];
}

const HOST = "http://world.local/";
const MEDIA = fileURLToPath(new URL("../public/media/home/", import.meta.url));

export async function openLandscape(browser: Browser) {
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
  const page = await browser.newPage({ viewport: { width: 2000, height: 1500 } });
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  await page.route(`${HOST}**`, (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (name.endsWith(".js"))
      return route.fulfill({ contentType: "text/javascript", body: script });
    if (name.endsWith(".webp"))
      return route.fulfill({ contentType: "image/webp", body: readFileSync(MEDIA + name) });
    const body = `<!doctype html><style>${tokens}</style><body style="background: var(--bg)">`;
    return route.fulfill({ contentType: "text/html", body });
  });
  await page.goto(HOST);

  /** What the camera sees with the study `at` in front, on the page's own ground, as a PNG. */
  return async (view: View, theme: "dark" | "light", at = 0) => {
    const url = await page.evaluate(
      async ({ v, at, theme, host }) => {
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
        const { startWorld } = await import(`${host}world.js` as string);
        await new Promise<void>((onReady, fail) => {
          const still = { ...v.still, ratio: v.ratio, media: host };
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
      { v: view, at, theme, host: HOST },
    );
    return Buffer.from(url.split(",")[1] ?? "", "base64");
  };
}
