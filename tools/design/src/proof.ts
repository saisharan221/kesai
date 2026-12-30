// The proof on kesai.dev/design: one prompt-only build beside one With Kesai build, both scored by
// today's check_design, with the position of each finding the page circles. Nothing on the page is
// typed by hand: counts, sizes, contrast and rectangles all come from here.
//   bun run proof        → apps/web/src/content/design-proof.json + the four screenshots
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { checkDesign } from "../../../apps/mcp/src/design/checks.ts";
import { capture, VIEWPORTS, type ViewportName } from "./render.ts";

const ROOT = resolve(import.meta.dir, "../../..");
const RUNS = resolve(ROOT, "tools/design/eval/runs");
const MEDIA = resolve(ROOT, "apps/web/public/media/design");
const SIZES: ViewportName[] = ["desktop", "tablet", "phone"];

const BUILDS = {
  promptOnly: { run: "2026-12-04/baseline/dashboard.html", shot: "proof-prompt-only" },
  withKesai: { run: "2026-12-04-v8/kesai/dashboard-soft.html", shot: "proof-with-kesai" },
} as const;

/** What the page circles, and the check each one was flagged by. */
const MARKS = [
  { id: "eyebrow", check: "eyebrow", selector: "div.eyebrow" },
  { id: "accent-word", check: "gradient-text", selector: "h1 em, h1 i, h1 span" },
  { id: "small-label", check: "min-text-size", selector: "#kpis > div:nth-of-type(2) dt" },
  { id: "explainer", check: "explainers", selector: "h2 + p" },
] as const;

const score = async (file: string) => {
  const caps = await capture(resolve(RUNS, file), { viewports: SIZES, themes: ["light"] });
  const result = checkDesign({
    audits: caps.map((c) => c.audit),
    console: caps.flatMap((c) => c.console),
  });
  const ids = (status: string) =>
    result.findings.filter((f) => f.status === status).map((f) => f.id);
  return { playbook: result.playbook, fails: ids("fail"), warns: ids("warn") };
};

const [promptOnly, withKesai] = await Promise.all([
  score(BUILDS.promptOnly.run),
  score(BUILDS.withKesai.run),
]);

const flagged = new Set([...promptOnly.fails, ...promptOnly.warns]);
for (const m of MARKS)
  if (!flagged.has(m.check)) throw new Error(`${m.id}: check_design no longer flags ${m.check}`);

const browser = await chromium.launch();
const measure = async (viewport: "desktop" | "phone") => {
  const context = await browser.newContext({
    viewport: VIEWPORTS[viewport],
    deviceScaleFactor: 2,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const suffix = viewport === "phone" ? "-phone" : "";
  const page = await context.newPage();
  const open = async (build: { run: string; shot: string }) => {
    await page.goto(pathToFileURL(resolve(RUNS, build.run)).href);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await sharp(await page.screenshot())
      .webp({ quality: 82 })
      .toFile(resolve(MEDIA, `${build.shot}${suffix}.webp`));
  };
  await open(BUILDS.withKesai);
  await open(BUILDS.promptOnly);
  const marks = await page.evaluate(
    (list) =>
      list.map(({ id, check, selector }) => {
        const el = document.querySelector(selector);
        if (!el) throw new Error(`${id}: ${selector} not found`);
        // The text's own lines, not the block it sits in.
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = [...range.getClientRects()].map((r) =>
          [r.x, r.y, r.width, r.height].map(Math.round),
        );
        return { id, check, fontSize: Number.parseFloat(getComputedStyle(el).fontSize), lines };
      }),
    MARKS.map((m) => ({ ...m })),
  );
  await context.close();
  return marks;
};
const [desktop, phone] = await Promise.all([measure("desktop"), measure("phone")]);

// This benchmark build scrolls itself 40px on load; its screenshot on the page starts at the top.
const settings = await browser.newPage({ viewport: VIEWPORTS.desktop, colorScheme: "light" });
await settings.goto(pathToFileURL(resolve(RUNS, "2026-12-04/baseline/settings.html")).href);
await settings.evaluate(() => document.fonts.ready);
await settings.waitForTimeout(400);
await settings.evaluate(() => scrollTo(0, 0));
await sharp(await settings.screenshot())
  .webp({ quality: 82 })
  .toFile(resolve(MEDIA, "settings-baseline.webp"));
await browser.close();

const out = resolve(ROOT, "apps/web/src/content/design-proof.json");
writeFileSync(
  out,
  `${JSON.stringify(
    {
      checkedOn: new Date().toISOString().slice(0, 10),
      playbook: promptOnly.playbook,
      promptOnly: { fails: promptOnly.fails, warns: promptOnly.warns },
      withKesai: { fails: withKesai.fails, warns: withKesai.warns },
      marks: { desktop, phone },
    },
    null,
    2,
  )}\n`,
);
console.log(
  `${out}\nprompt only ${promptOnly.fails.length} fail, with Kesai ${withKesai.fails.length}`,
);
