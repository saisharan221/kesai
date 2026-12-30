/**
 * Makes the chart of Skerry, the made-up ferry line whose app is one of the examples on the home page
 * (public/media/home/sea-*.webp; src/components/home/examples/skerry), with sea/relief.ts:
 *
 *   bun run apps/web/scripts/sea-pictures.ts
 */
import { statSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const from = createRequire(new URL("../../../tools/sites/package.json", import.meta.url));
const { chromium } = from("playwright") as typeof import("playwright");
const sharp = from("sharp") as typeof import("sharp").default;
const OUT = fileURLToPath(new URL("../public/media/home/", import.meta.url));

interface Picture {
  name: string;
  /** The part of the world on it, in the app's pixels: left, top, width, height. */
  box: readonly [number, number, number, number];
  /** Pixels for each of those. */
  scale: number;
  /** Inside the app the sea is bright and the land has a surface; beside it the page shows through. */
  inApp: boolean;
  quality: number;
}

/** skerry.css places them by these boxes. */
const PICTURES: readonly Picture[] = [
  { name: "sea", box: [0, 0, 1200, 720], scale: 2, inApp: true, quality: 72 },
  { name: "sea-phone", box: [340, 90, 560, 630], scale: 1.8, inApp: true, quality: 70 },
];

const built = await Bun.build({
  entrypoints: [fileURLToPath(new URL("./sea/relief.ts", import.meta.url))],
  target: "browser",
  define: { "import.meta.env.DEV": "true" },
});
const script = await built.outputs[0]?.text();
if (!script) throw new Error("relief.ts did not build");

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1500 } });
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  await page.route("http://sea.local/**", (route) =>
    route.request().url().endsWith(".js")
      ? route.fulfill({ contentType: "text/javascript", body: script })
      : route.fulfill({ contentType: "text/html", body: "<!doctype html><body style='margin:0'>" }),
  );
  await page.goto("http://sea.local/");
  for (const theme of ["dark", "light"] as const) {
    for (const p of PICTURES) {
      const url = await page.evaluate(
        async ({ box: [x, y, w, h], scale, inApp, theme }) => {
          document.documentElement.dataset.theme = theme;
          const canvas = document.createElement("canvas");
          const screen = document.createElement("div");
          canvas.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`;
          // The app's corner, and as much of the app as there is on the picture.
          const size = inApp ? "width:3000px;height:3000px" : "width:0;height:0";
          const at = inApp ? { x: Math.min(-x, 0), y: Math.min(-y, 0) } : { x: -x, y: -y };
          screen.style.cssText = `position:absolute;left:${at.x}px;top:${at.y}px;${size}`;
          document.body.replaceChildren(canvas, screen);
          const { startRelief } = await import("http://sea.local/relief.js" as string);
          if (!startRelief(canvas, { screen, still: scale, glass: { rim: 0, round: 0 } })) {
            throw new Error("WebGL2 did not start");
          }
          return canvas.toDataURL("image/png");
        },
        { ...p, theme },
      );
      const [name, suffix] = p.name.split("-");
      const file = `${OUT}${name}-${theme}${suffix ? `-${suffix}` : ""}.webp`;
      const picture = sharp(Buffer.from(url.split(",")[1] ?? "", "base64"));
      const options = { quality: p.quality, alphaQuality: 80, effort: 6, smartSubsample: true };
      await (p.inApp ? picture.removeAlpha() : picture).webp(options).toFile(file);
      console.log(file.slice(OUT.length), `${Math.round(statSync(file).size / 1024)} KB`);
    }
  }
} finally {
  await browser.close();
}
