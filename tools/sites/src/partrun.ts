/**
 * Runs one self-hosted part teardown from a spec (`selfhost/<slug>/parts/<part>.ts`):
 *
 *   states × variants → whole-screen images + boxes, background checked against pixels
 *   keyboard checks   → each in a fresh page, observed (a failed check carries its note)
 *   axe               → scoped to the part, rules recorded
 *   source            → the defining line, read in the checkout and tied to a tagged DOM element
 *   measured, motion  → computed styles with source lines (deep.ts)
 *   element boxes     → where each anatomy element sits on the default-state crop (deep.ts)
 *   keyboard flow     → webm + frames + virtual screen reader output (deep.ts)
 *
 * Writes `content/<site>/evidence/<part>.json` (everything, raw) and the contract fields on the
 * part in `site.json` (source, states, box, boxPhone, a11y). Nothing is inferred: a state that
 * could not be reached is not listed, and says why in the evidence.
 *
 * `--elements` re-measures only the element boxes against the screenshots already on disk and
 * adds them to the evidence file; nothing else is re-captured or rewritten.
 */
import fs from "node:fs";
import path from "node:path";
import {
  AXE_IMPACTS,
  type AxeRule,
  type PartA11y,
  type PartBox,
  type PartState,
  type PartStateCapture,
  type ScreenVariant,
} from "@cc/core/sites";
import { type Browser, chromium, type Page } from "playwright";
import { FREEZE_CSS, newCaptureContext, PHONE } from "./capture.ts";
import { type CropMargin, loadSite, saveSite, stateImageFile } from "./content.ts";
import {
  type AnatomyEntry,
  ELEMENT_VARIANTS,
  type FlowStep,
  type Measured,
  type MeasuredElement,
  measurePart,
  partElements,
  recordFlow,
} from "./deep.ts";
import { CONTENT_DIR } from "./paths.ts";
import { loadSession, refusedHosts, selfHostedGoto } from "./selfhost.ts";
import {
  finishAnimations,
  runAxe,
  type StateShot,
  shootState,
  sourceOf,
  writeEvidence,
} from "./teardown.ts";

export interface Lock {
  repo: string;
  tag: string;
  commit: string;
  licence: string;
}

export interface KeyboardResult {
  pass: boolean;
  /** Required when the check fails: what happened instead. */
  note?: string;
  observed?: unknown;
}

export interface PartSpec {
  site: string;
  screen: string;
  part: string;
  lock: Lock;
  checkout: string;
  /** Repo-relative folders holding the product's stylesheets (rule-level source lines). */
  styleRoots?: string[];
  viewport?: { width: number; height: number };
  /** Route on the local instance the part lives on. */
  route: string;
  /** Wait for this after load (the app is ready). */
  ready: string;
  /** Bring the part into its default state on a freshly loaded page. */
  open: (page: Page, variant: ScreenVariant) => Promise<void>;
  /**
   * CSS px of plain surface around the part's box (default 0). Only for a part without an edge of
   * its own: around anything that floats over the page or sits next to other UI it would show a
   * piece of a neighbour. Written to site.json as `pad`.
   */
  pad?: number;
  /** Image px the pictures keep around the box, where `selector` is only the inside of the part. */
  margin?: CropMargin;
  /** The part's root element (what is boxed and cropped). */
  selector: (variant: ScreenVariant) => string;
  /** The element carrying the part's role (defaults to `selector`), e.g. a dialog's outer node. */
  roleSelector?: string;
  /** What axe runs on (defaults to `roleSelector`, then `selector`). */
  axeSelector?: string;
  /** Each state is driven from a freshly opened part. `default` is shot right after `open`. */
  states: {
    state: PartState;
    variants: ScreenVariant[];
    note: string;
    drive?: (page: Page, variant: ScreenVariant) => Promise<void>;
  }[];
  /** States that do not exist for this part, with what was tried (evidence only). */
  notApplicable?: Partial<Record<PartState, string>>;
  keyboard: {
    id: string;
    check: string;
    /** Runs on a fresh page that is loaded but not opened (the check decides how it opens). */
    run: (page: Page) => Promise<KeyboardResult>;
  }[];
  /** The defining line: verified in the checkout and tied to an element in the DOM. */
  source: {
    path: string;
    component: string;
    /** Matches the defining line in `path`. */
    line: RegExp;
    /** An element in the open part whose `data-kesai-src` points into `path` or a file it renders. */
    tagged: string;
  };
  anatomy: AnatomyEntry[];
  flow: { name: string; steps: FlowStep[]; frameSelector: string; framePad?: number };
}

const settle = (page: Page, ms = 500) => page.waitForTimeout(ms);

export async function openPage(
  browser: Browser,
  spec: PartSpec,
  variant: ScreenVariant,
  freeze = true,
): Promise<Page> {
  const ctx = await newCaptureContext(
    browser,
    { slug: spec.site, captureMethod: "self-hosted" },
    variant,
    variant === "phone" ? PHONE : (spec.viewport ?? { width: 1440, height: 900 }),
  );
  const page = await ctx.newPage();
  const { origin } = await loadSession(spec.site);
  await selfHostedGoto(page, new URL(spec.route, origin).toString());
  await page.locator(spec.ready).first().waitFor({ timeout: 30_000 });
  if (freeze) await page.addStyleTag({ content: FREEZE_CSS });
  await settle(page, 400);
  return page;
}

function definitionSource(spec: PartSpec) {
  const lines = fs.readFileSync(path.join(spec.checkout, spec.source.path), "utf8").split("\n");
  const line = lines.findIndex((l) => spec.source.line.test(l)) + 1;
  if (!line) throw new Error(`${spec.source.path}: no line matches ${spec.source.line}`);
  return {
    path: spec.source.path,
    line,
    component: spec.source.component,
    url: `${spec.lock.repo}/blob/${spec.lock.commit}/${spec.source.path}#L${line}`,
    text: (lines[line - 1] ?? "").trim(),
  };
}

/** By more than a CSS px of a 1440px screen: a box that hugs its part shows it. */
const boxesDiffer = (a: PartBox, b: PartBox) =>
  (["x", "y", "w", "h"] as const).some((k) => Math.abs(a[k] - b[k]) > 0.0007);

/** Element boxes on the default-state screenshot of one variant; the page shows that state. */
function elementsOn(page: Page, spec: PartSpec, variant: ScreenVariant, box: PartBox) {
  return partElements(page, {
    anatomy: spec.anatomy,
    selector: spec.selector(variant),
    screenshot: stateImageFile(spec.site, spec.screen, spec.part, "default", variant),
    box,
    pad: spec.pad ?? 0,
    margin: spec.margin,
    variant,
  });
}

/** The file's text, or null when it does not exist (read directly: no exists-then-read race). */
function readIfExists(file: string): string | null {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

/**
 * Only the element boxes: opens the default state as the screenshots were taken (frozen, open
 * animations finished) and writes `measured.elements` into the evidence already on disk.
 */
export async function runElements(spec: PartSpec): Promise<void> {
  const part = loadSite(spec.site)
    .screens.find((s) => s.slug === spec.screen)
    ?.parts.find((p) => p.slug === spec.part);
  const def = part?.states?.find((s) => s.state === "default");
  const box = def?.box ?? part?.box;
  const file = path.join(CONTENT_DIR, spec.site, "evidence", `${spec.part}.json`);
  const text = readIfExists(file);
  if (!def || !box || text === null) {
    throw new Error(`${spec.site}/${spec.part}: run the full capture first`);
  }
  const browser = await chromium.launch();
  const elements: MeasuredElement[] = [];
  try {
    for (const variant of ELEMENT_VARIANTS.filter((v) => def.variants.includes(v))) {
      const page = await openPage(browser, spec, variant);
      try {
        await spec.open(page, variant);
        await settle(page, 500);
        await finishAnimations(page);
        elements.push(...(await elementsOn(page, spec, variant, box)));
      } finally {
        await page.context().close();
      }
    }
  } finally {
    await browser.close();
  }
  const evidence = JSON.parse(text) as { measured?: Measured };
  if (!evidence.measured) throw new Error(`${spec.site}/${spec.part}: no measured values yet`);
  evidence.measured.elements = elements;
  fs.writeFileSync(file, `${JSON.stringify(evidence, null, 2)}\n`);
  console.log(`[${spec.part}] ${elements.length} element boxes → ${path.relative(".", file)}`);
}

export async function runPart(spec: PartSpec): Promise<void> {
  if (process.argv.includes("--elements")) return runElements(spec);
  const browser = await chromium.launch();
  const shots: StateShot[] = [];
  const elements: MeasuredElement[] = [];
  const skipped: { state: PartState; variant: ScreenVariant; why: string }[] = [];
  const refused = new Set<string>();
  const track = (page: Page) => {
    for (const h of refusedHosts.get(page.context()) ?? []) refused.add(h);
  };
  try {
    // 1. States × variants.
    for (const st of spec.states) {
      for (const variant of st.variants) {
        const page = await openPage(browser, spec, variant);
        try {
          await spec.open(page, variant);
          await st.drive?.(page, variant);
          await settle(page, 500);
          const shot = await shootState(page, {
            site: spec.site,
            screen: spec.screen,
            part: spec.part,
            selector: spec.selector(variant),
            state: st.state,
            variant,
            pad: spec.pad ?? 0,
            margin: spec.margin,
          });
          shots.push(shot);
          // Element boxes on the very page the default screenshot was taken from.
          // A failure here costs the boxes, never the state that was just captured.
          if (st.state === "default" && ELEMENT_VARIANTS.includes(variant)) {
            elements.push(
              ...(await elementsOn(page, spec, variant, shot.box).catch((error) => {
                console.warn(`[${spec.part}] no element boxes for ${variant}: ${String(error)}`);
                return [];
              })),
            );
          }
        } catch (error) {
          skipped.push({ state: st.state, variant, why: String(error).slice(0, 300) });
        } finally {
          track(page);
          await page.context().close();
        }
      }
    }
    const failedBg = shots.filter((s) => !s.background.pass);
    if (failedBg.length) {
      throw new Error(
        `background cross-check failed: ${failedBg.map((s) => `${s.state}/${s.variant} (${s.background.note})`).join(", ")}`,
      );
    }

    // 2. Keyboard checks, each on a fresh unfrozen page.
    const keyboard: {
      id: string;
      check: string;
      pass: boolean;
      note?: string;
      observed?: unknown;
    }[] = [];
    for (const k of spec.keyboard) {
      const page = await openPage(browser, spec, "light", false);
      try {
        const r = await k.run(page);
        if (!r.pass && !r.note) throw new Error(`${k.id} failed without a note`);
        keyboard.push({
          id: k.id,
          check: k.check,
          pass: r.pass,
          ...(r.pass ? {} : { note: r.note }),
          observed: r.observed,
        });
      } finally {
        track(page);
        await page.context().close();
      }
    }

    // 3. Source, role, axe and measured values on the open part (light, then dark values).
    // Unfrozen: FREEZE_CSS sets `transition: none`, which would hide every transition. The
    // settle lets open animations finish first.
    const source = definitionSource(spec);
    const page = await openPage(browser, spec, "light", false);
    let measured: Measured;
    let role = "unknown";
    let tagged: Awaited<ReturnType<typeof sourceOf>>;
    let axe: Awaited<ReturnType<typeof runAxe>>;
    try {
      await spec.open(page, "light");
      await settle(page, 600);
      tagged = await sourceOf(page, spec.source.tagged, {
        url: spec.lock.repo,
        commit: spec.lock.commit,
        checkout: spec.checkout,
      });
      // A defining file that renders only components (no DOM of its own) is tied through the
      // first tagged element it renders directly: the element's component appears in the file.
      const rendersTagged =
        !!tagged.component &&
        fs
          .readFileSync(path.join(spec.checkout, spec.source.path), "utf8")
          .split("\n")
          // `<Tag ` / `<Tag>`, or `<Tag` alone at the end of a line (its props on the next lines).
          .some((l) => new RegExp(`<${tagged.component}(\\s|>|$)`).test(l));
      if (tagged.path !== spec.source.path && !rendersTagged) {
        throw new Error(
          `${spec.source.tagged} is tagged from ${tagged.path}, not ${spec.source.path}: pick an element the defining file renders`,
        );
      }
      if (!tagged.verified) {
        throw new Error(
          `${spec.source.tagged} tag ${tagged.path}:${tagged.line} does not match the file`,
        );
      }
      role = await computedRole(page, spec.roleSelector ?? spec.selector("light"));
      axe = await runAxe(page, spec.axeSelector ?? spec.roleSelector ?? spec.selector("light"));
      measured = await measurePart(page, spec.anatomy, {
        checkout: spec.checkout,
        styleRoots: spec.styleRoots,
      });
    } finally {
      track(page);
      await page.context().close();
    }
    const dark = await openPage(browser, spec, "dark", false);
    try {
      await spec.open(dark, "dark");
      await settle(dark, 600);
      const d = await measurePart(dark, spec.anatomy, {
        checkout: spec.checkout,
        styleRoots: spec.styleRoots,
        variant: "dark",
      });
      // Dark values only where they differ (colours, mostly).
      const light = new Map(measured.values.map((v) => [`${v.element}.${v.property}`, v.value]));
      measured.values.push(
        ...d.values.filter((v) => light.get(`${v.element}.${v.property}`) !== v.value),
      );
    } finally {
      track(dark);
      await dark.context().close();
    }
    if (elements.length) measured.elements = elements;

    // 4. Keyboard flow: recording, frames, screen reader.
    const { recording, screenReader } = await recordFlow(browser, {
      site: { slug: spec.site, captureMethod: "self-hosted" },
      screen: spec.screen,
      part: spec.part,
      flow: spec.flow.name,
      viewport: spec.viewport,
      setup: async (p) => {
        const { origin } = await loadSession(spec.site);
        await selfHostedGoto(p, new URL(spec.route, origin).toString());
        await p.locator(spec.ready).first().waitFor({ timeout: 30_000 });
        await settle(p, 600);
      },
      steps: spec.flow.steps,
      frameSelector: spec.flow.frameSelector,
      framePad: spec.flow.framePad,
    });

    // 5. Contract fields.
    const partBox = shots.find((s) => s.state === "default" && s.variant === "light")?.box;
    const partBoxPhone = shots.find((s) => s.state === "default" && s.variant === "phone")?.box;
    if (!partBox) throw new Error("no default light capture");
    const states: PartStateCapture[] = [];
    for (const shot of shots) {
      const def = spec.states.find((s) => s.state === shot.state);
      let st = states.find((s) => s.state === shot.state);
      if (!st) {
        st = { state: shot.state, variants: [], ...(def?.note ? { note: def.note } : {}) };
        states.push(st);
      }
      st.variants.push(shot.variant);
      if (shot.variant === "phone" && partBoxPhone && boxesDiffer(shot.box, partBoxPhone)) {
        st.boxPhone = shot.box;
      }
      if (shot.variant === "light" && boxesDiffer(shot.box, partBox)) st.box = shot.box;
    }
    const rules: AxeRule[] = axe.violations
      .map((v) => ({
        id: v.id,
        impact: (AXE_IMPACTS as readonly string[]).includes(v.impact ?? "")
          ? (v.impact as AxeRule["impact"])
          : "minor",
        nodes: v.nodes,
        help: v.help,
      }))
      .sort((a, b) => AXE_IMPACTS.indexOf(b.impact) - AXE_IMPACTS.indexOf(a.impact));
    const a11y: PartA11y = {
      role,
      keyboard: keyboard.map(({ id, check, pass, note }) => ({
        id,
        check,
        pass,
        ...(note ? { note } : {}),
      })),
      axe: {
        violations: rules.length,
        checkedAt: axe.checkedAt,
        ...(rules.length ? { rules } : {}),
      },
    };

    writeEvidence(spec.site, spec.part, {
      capturedAt: new Date().toISOString(),
      instance: { tag: spec.lock.tag, commit: spec.lock.commit },
      source: { chosen: source, tagged },
      states: shots,
      skipped,
      notApplicable: spec.notApplicable ?? {},
      keyboard,
      axe,
      measured,
      recordings: [recording],
      screenReader,
      refusedHosts: [...refused].sort(),
    });

    const site = loadSite(spec.site);
    const part = site.screens
      .find((s) => s.slug === spec.screen)
      ?.parts.find((p) => p.slug === spec.part);
    if (!part) throw new Error(`content/${spec.site}/site.json has no ${spec.screen}/${spec.part}`);
    part.source = {
      path: source.path,
      line: source.line,
      component: source.component,
      url: source.url,
    };
    part.states = states;
    part.a11y = a11y;
    part.box = partBox;
    part.pad = spec.pad ?? 0;
    if (spec.margin === undefined) delete part.margin;
    else part.margin = spec.margin;
    if (partBoxPhone) part.boxPhone = partBoxPhone;
    saveSite(site);

    const pass = keyboard.filter((k) => k.pass).length;
    console.log(`\n[${spec.part}] source ${source.url}`);
    console.log(`[${spec.part}] tagged ${tagged.path}:${tagged.line} (${tagged.component})`);
    console.log(
      `[${spec.part}] states: ${states.map((s) => `${s.state}(${s.variants.join("/")})`).join(", ")}`,
    );
    for (const s of skipped)
      console.log(`[${spec.part}] not listed: ${s.state}/${s.variant}: ${s.why}`);
    console.log(
      `[${spec.part}] role ${role}; keyboard ${pass}/${keyboard.length}; axe ${rules.length} (${rules.map((r) => r.id).join(", ")})`,
    );
    for (const k of keyboard.filter((k) => !k.pass))
      console.log(`[${spec.part}]   FAIL ${k.id}: ${k.note}`);
    const sourced = measured.values.filter((v) => v.source).length;
    console.log(
      `[${spec.part}] measured ${measured.values.length} values (${sourced} with source), ${measured.motion.length} motion`,
    );
    console.log(`[${spec.part}] recording ${recording.file}, ${recording.frames.length} frames`);
    for (const s of screenReader.steps)
      console.log(`[${spec.part}]   ${s.key} → ${JSON.stringify(s.spoken)}`);
    if (refused.size) console.log(`[${spec.part}] refused hosts: ${[...refused].join(", ")}`);
  } finally {
    await browser.close();
  }
}

async function computedRole(page: Page, selector: string): Promise<string> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("Accessibility.enable");
  const doc = (await cdp.send("DOM.getDocument", { depth: 0 })) as { root: { nodeId: number } };
  const { nodeId } = (await cdp.send("DOM.querySelector", {
    nodeId: doc.root.nodeId,
    selector,
  })) as {
    nodeId: number;
  };
  const { nodes } = (await cdp.send("Accessibility.getPartialAXTree", {
    nodeId,
    fetchRelatives: false,
  })) as {
    nodes: { role?: { value: string } }[];
  };
  await cdp.detach().catch(() => {});
  return nodes[0]?.role?.value ?? "unknown";
}

/** What has focus, for keyboard checks. */
export function activeInfo(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return { tag: "body", name: "", src: null as string | null };
    const name = (el.getAttribute("aria-label") ?? el.textContent ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 60);
    return { tag: el.tagName.toLowerCase(), name, src: el.getAttribute("data-kesai-src") };
  });
}
