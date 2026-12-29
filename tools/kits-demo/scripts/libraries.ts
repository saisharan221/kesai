/**
 * The home page's comparison: one part as several well-known libraries draw it, at its real size.
 * Photographed from the live previews, so run it again when a library's preview is rebuilt:
 *
 *   bun run libraries            every part
 *   bun run libraries calendar   only this one
 *
 * Writes apps/web/public/media/compare/<library>-<item>-<theme>.webp (the part, cut out of its page)
 * and their sizes and page colours to apps/web/src/components/home/compare-shots.json.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium, type Page } from "playwright";
import sharp from "sharp";

const ORIGIN = "https://previews.kesai.dev";
const WEB = path.resolve(import.meta.dir, "../../../apps/web");
const OUT = path.join(WEB, "public/media/compare");
const DATA = path.join(WEB, "src/components/home/compare-shots.json");
const SCALE = 2;
/** The previews show today's month; this keeps every picture on the same one. */
const TODAY = new Date("2026-05-12T10:00:00");

const menu = (page: Page) => page.locator("button").first().click();

interface Part {
  /** The comparison's page: /compare/<type>. */
  type: string;
  /** `<library>/<item>`, left to right, and how to open the ones that start closed. */
  items: Record<string, ((page: Page) => Promise<void>) | null>;
}

const PARTS: Part[] = [
  {
    type: "dropdown-menu",
    items: {
      "shadcn/dropdown-menu": menu,
      "mui/dropdown-menu": menu,
      "ant-design/dropdown-menu": menu,
      "mantine/dropdown-menu": menu,
    },
  },
  {
    type: "chart",
    items: { "shadcn/chart": null, "mui/chart": null, "mantine/chart": null },
  },
  {
    type: "calendar",
    items: {
      "shadcn/calendar": null,
      "mui/calendar": null,
      "mantine/calendar": null,
      "heroui/calendar": null,
    },
  },
  {
    type: "form",
    items: { "mui/form": null, "ant-design/form": null, "mantine/form": null },
  },
];

interface Shot {
  width: number;
  height: number;
  /** The library's own page colour, which the part is shown on. */
  page: string;
}

const hex = (rgb: Uint8Array | Buffer) =>
  `#${[...rgb.subarray(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

const asked = process.argv.slice(2);
const parts = asked.length ? PARTS.filter((p) => asked.includes(p.type)) : PARTS;
const data: Record<string, Record<string, Record<string, Shot>>> = asked.length
  ? JSON.parse(fs.readFileSync(DATA, "utf8"))
  : {};
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let total = 0;
try {
  for (const part of parts) {
    const shots: Record<string, Record<string, Shot>> = {};
    for (const [id, open] of Object.entries(part.items)) {
      const [library, item] = id.split("/");
      const themes: Record<string, Shot> = {};
      for (const theme of ["dark", "light"] as const) {
        const page = await browser.newPage({
          viewport: { width: 1000, height: 900 },
          deviceScaleFactor: SCALE,
          reducedMotion: "reduce",
          colorScheme: theme,
        });
        await page.clock.setFixedTime(TODAY);
        const res = await page.goto(`${ORIGIN}/${library}/p/${item}.html?mode=${theme}`, {
          waitUntil: "networkidle",
        });
        if (!res?.ok()) throw new Error(`${id}: HTTP ${res?.status()}`);
        await page.evaluate(() => document.fonts.ready);
        if (open) {
          await open(page);
          await page.mouse.move(990, 890);
        }
        await page.waitForTimeout(800);
        const full = await page.screenshot();
        await page.close();

        const corner = await sharp(full)
          .extract({ left: 0, top: 0, width: 1, height: 1 })
          .removeAlpha()
          .raw()
          .toBuffer();
        const cut = await sharp(full)
          .trim({ background: hex(corner), threshold: 6 })
          .toBuffer({ resolveWithObject: true });
        const file = path.join(OUT, `${library}-${item}-${theme}.webp`);
        await sharp(cut.data).webp({ quality: 86, effort: 6 }).toFile(file);
        const bytes = fs.statSync(file).size;
        total += bytes;
        themes[theme] = {
          width: Math.ceil(cut.info.width / SCALE),
          height: Math.ceil(cut.info.height / SCALE),
          page: hex(corner),
        };
        console.log(
          `${path.basename(file)} ${themes[theme].width}×${themes[theme].height} ${Math.round(bytes / 1024)} KB`,
        );
      }
      shots[id] = themes;
    }
    data[part.type] = shots;
  }
} finally {
  await browser.close();
}
const order = PARTS.filter((p) => data[p.type]).map((p) => [p.type, data[p.type]]);
fs.writeFileSync(DATA, `${JSON.stringify(Object.fromEntries(order), null, 2)}\n`);
console.log(`${Math.round(total / 1024)} KB in all`);
