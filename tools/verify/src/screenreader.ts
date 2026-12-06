/**
 * What a screen reader announces after each key of a part's keyboard flow, recorded from inside
 * the page under test. The transcript has the contract's shape (`screenReaderSchema` in
 * @cc/core/sites), the one the capture wrote for the original, so the two sit side by side.
 *
 * The reader is `@guidepup/virtual-screen-reader`: the capture's own copy (resolved through
 * tools/sites, so the version is the same by construction), started the same way and read after
 * the same waits as tools/sites/src/screenreader.ts. It reads the accessibility tree and follows
 * focus and live regions. It is not VoiceOver or NVDA: quote it as "a virtual screen reader
 * announces".
 *
 * One rule is added here. The virtual reader speaks when focus moves; it says nothing when a key
 * moves `aria-activedescendant` on the element that keeps focus, which is how a combobox or
 * listbox tells a real screen reader which option is active. So when a key changes that attribute
 * and focus stays put, the newly referenced element is read with the same reader (a second
 * instance started on that element, which touches neither focus nor the page) and the step is
 * marked `via: "aria-activedescendant"`. A part that moves its highlight without the attribute
 * stays silent, as it does for a real screen reader.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { type ScreenReaderRun, screenReaderSchema } from "@cc/core/sites";
import { type BrowserContextOptions, chromium, type Page } from "playwright";
import { CONTENT_DIR, type PartData, VERIFY_DIR } from "./data.ts";
import { resultsPath } from "./results.ts";
import type { Run } from "./run.ts";
import { type Adapter, ensureClosed } from "./suite.ts";
import { standing } from "./toolbar.ts";

const PKG = "@guidepup/virtual-screen-reader";
/** tools/sites pins the reader for the capture; verify reads the same install. */
const fromSites = createRequire(path.resolve(VERIFY_DIR, "..", "sites", "package.json"));

/** One key of a flow and what was said after it; `via` when it wasn't focus that said it. */
export type SpokenStep = ScreenReaderRun["steps"][number] & { via?: "aria-activedescendant" };
/** The contract's screen-reader run, with the marked steps. */
export type Transcript = Omit<ScreenReaderRun, "steps"> & { steps: SpokenStep[] };

let bundle: { code: string; version: string } | undefined;

/** The package's own browser build: one ES module with no imports, loaded as-is. */
function reader(): { code: string; version: string } {
  bundle ??= {
    code: fs.readFileSync(fromSites.resolve(`${PKG}/browser.js`), "utf8"),
    version: (fromSites(`${PKG}/package.json`) as { version: string }).version,
  };
  return bundle;
}

/** The tool and version behind a transcript, e.g. "@guidepup/virtual-screen-reader@0.33.0". */
export const screenReaderTool = (): string => `${PKG}@${reader().version}`;

interface Vsr {
  start(o: { container: Element }): Promise<void>;
  stop(): Promise<void>;
  spokenPhraseLog(): Promise<string[]>;
  clearSpokenPhraseLog(): Promise<void>;
}
interface Injected {
  virtual: Vsr;
  Virtual: new () => Vsr;
  /** Where focus and its active descendant were before the key. */
  before?: { el: Element | null; id: string | null };
}
type Host = { __kesaiVsr?: Injected };

/** Inject (once per document) and start the reader on the whole document, with an empty log. */
export async function startScreenReader(page: Page): Promise<void> {
  await page.evaluate(async (code) => {
    const w = window as unknown as Host;
    if (!w.__kesaiVsr) {
      const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
      try {
        const m = (await import(url)) as Injected;
        w.__kesaiVsr = { virtual: m.virtual, Virtual: m.Virtual };
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    const { virtual } = w.__kesaiVsr;
    await virtual.stop().catch(() => {});
    await virtual.start({ container: document.body });
    await virtual.clearSpokenPhraseLog();
  }, reader().code);
}

/** Note where focus is, before a key: `spokenSince` compares against it. */
function markFocus(page: Page): Promise<void> {
  return page.evaluate(() => {
    const vsr = (window as unknown as Host).__kesaiVsr;
    const el = document.activeElement;
    if (vsr) vsr.before = { el, id: el?.getAttribute("aria-activedescendant") ?? null };
  });
}

/** Everything announced since the last call, and whether it came from the active descendant. */
function spokenSince(page: Page): Promise<{ spoken: string[]; viaActiveDescendant: boolean }> {
  return page.evaluate(async () => {
    const vsr = (window as unknown as Host).__kesaiVsr;
    if (!vsr) throw new Error("the screen reader is not on this page");
    const spoken = await vsr.virtual.spokenPhraseLog();
    await vsr.virtual.clearSpokenPhraseLog();
    const el = document.activeElement;
    const id = el?.getAttribute("aria-activedescendant") ?? null;
    const target = id ? document.getElementById(id) : null;
    if (!target || !vsr.before || vsr.before.el !== el || vsr.before.id === id) {
      return { spoken, viaActiveDescendant: false };
    }
    // Focus stayed and its active descendant changed: read the element it now points at.
    const scoped = new vsr.Virtual();
    await scoped.start({ container: target });
    const [phrase] = await scoped.spokenPhraseLog();
    await scoped.stop();
    return phrase
      ? { spoken: [...spoken, phrase], viaActiveDescendant: true }
      : { spoken, viaActiveDescendant: false };
  });
}

/** The capture's transcript of the original (`evidence/<part>.json`), when it recorded one. */
export function capturedTranscript(
  part: Pick<PartData, "site" | "part">,
  contentDir = CONTENT_DIR,
): ScreenReaderRun | null {
  const file = path.join(contentDir, part.site, "evidence", `${part.part}.json`);
  if (!fs.existsSync(file)) return null;
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { screenReader?: unknown };
  const parsed = screenReaderSchema.safeParse(raw.screenReader);
  return parsed.success && parsed.data.steps.length ? parsed.data : null;
}

/**
 * The flow to drive: its name and its keys, as labels. The capture's own when it recorded one, so
 * the transcripts line up key for key; otherwise a default from the part's checks. Null: no flow.
 */
export function flowOf(
  part: PartData,
  contentDir = CONTENT_DIR,
): { flow: string; keys: string[] } | null {
  const captured = capturedTranscript(part, contentDir);
  if (captured) return { flow: captured.flow, keys: captured.steps.map((s) => s.key) };
  const has = (id: string) => part.checks.some((c) => c.id === id);
  if (has("arrow-down-moves")) {
    return {
      flow: "open-arrow-enter-escape",
      keys: ["open", "ArrowDown", "ArrowDown", "ArrowUp", "Enter", "open", "Escape"],
    };
  }
  if (has("escape-closes")) {
    return { flow: "open-tab-escape", keys: ["open", "Tab", "Tab", "Shift+Tab", "Escape"] };
  }
  if (has("arrow-moves") && has("one-tab-stop")) {
    return { flow: "tab-arrow-tab", keys: ["Tab", "ArrowRight", "ArrowRight", "Tab"] };
  }
  return null;
}

/** Keys the capture gave longer to settle: they run or close the part. */
const SLOW = new Set(["Enter", "Escape"]);
/** The most Tab presses a standing part's flow spends getting to its first tool. */
const LEAD_MAX = 20;

/** Is focus on one of the part's items, or on the control inside one? */
const onItem = (page: Page, a: Adapter): Promise<boolean> =>
  page.evaluate((item) => !!document.activeElement?.closest(item), a.item);

/**
 * Press each key and record what was announced after it. `keys` are labels: the first one opens
 * the part (pressed as the part's own open key), and so does every later key with the same label;
 * the rest are pressed as written ("ArrowDown", "Shift+Tab").
 *
 * The flow starts where the capture's did: at the page start, with focus on nothing. Only a part
 * with no shortcut is opened from its trigger, since Enter has to land on something.
 *
 * A standing part (a toolbar) is not opened. Its flow begins with the Tab presses that take focus
 * to its first tool, and how many that takes depends on what the page has before the part. So
 * the leading Tabs are pressed until focus is on a tool, however many the capture's page needed,
 * and the rest of the keys are pressed as written.
 */
export async function transcribe(page: Page, a: Adapter, keys: string[]): Promise<SpokenStep[]> {
  let openLabel: string | undefined;
  let openKey = "";
  let lead = 0;
  if (await standing(page, a)) {
    while (a.item && keys[lead] === "Tab") lead++;
  } else {
    const trigger = page.locator(a.trigger).first();
    await trigger.waitFor({ state: "visible", timeout: 30_000 });
    await ensureClosed(page, a);
    openKey = a.openKey || (await trigger.getAttribute("data-kesai-open-key")) || "Enter";
    openLabel = keys[0];
    if (openKey === "Enter") await trigger.focus();
    else await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  }
  await startScreenReader(page);
  await page.waitForTimeout(600);
  const steps: SpokenStep[] = [];
  const press = async (key: string) => {
    const opens = key === openLabel;
    await markFocus(page);
    await page.keyboard.press(opens ? openKey : key);
    if (opens) {
      await page
        .locator(a.part)
        .first()
        .waitFor({ state: "visible", timeout: 5_000 })
        .catch(() => {});
    }
    await page.waitForTimeout(opens || SLOW.has(key) ? 900 : 700);
    // A key that navigated took the reader with the old document: nothing was heard; restart.
    const heard = await spokenSince(page).catch(() => null);
    if (!heard) await startScreenReader(page).catch(() => {});
    steps.push({
      key,
      spoken: heard?.spoken ?? [],
      ...(heard?.viaActiveDescendant ? { via: "aria-activedescendant" as const } : {}),
    });
  };
  if (lead) {
    while (steps.length < LEAD_MAX && !(await onItem(page, a))) await press("Tab");
  }
  for (const key of keys.slice(lead)) await press(key);
  return steps;
}

/**
 * Drive the part's flow on `url` with the reader listening. Undefined when the part has no flow;
 * a flow that could not be driven is reported on stderr and leaves the run without a transcript.
 */
export async function recordTranscript(
  part: PartData,
  o: { url: string; adapter: Adapter; context?: BrowserContextOptions },
): Promise<Transcript | undefined> {
  const flow = flowOf(part);
  if (!flow) return undefined;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({
      viewport: part.viewport,
      reducedMotion: "reduce",
      ...o.context,
    });
    const page = await ctx.newPage();
    await page.goto(o.url, { waitUntil: "load", timeout: 60_000 });
    const transcript: Transcript = {
      tool: screenReaderTool(),
      flow: flow.flow,
      steps: await transcribe(page, o.adapter, flow.keys),
      checkedAt: new Date().toISOString(),
    };
    screenReaderSchema.parse(transcript);
    return transcript;
  } catch (err) {
    const msg = err instanceof Error ? (err.message.split("\n")[0] ?? "") : String(err);
    console.error(`kesai-verify: no screen-reader transcript: ${msg}`.slice(0, 240));
    return undefined;
  } finally {
    await browser.close();
  }
}

/**
 * An original run with the capture's transcript, unless the run recorded its own. The kit's run
 * then has the original's transcript beside it in the results file's `runs`.
 */
export function withRecordedTranscript(part: PartData, original: Run): Run {
  const captured = original.screenReader ? null : capturedTranscript(part);
  return captured ? { ...original, screenReader: captured } : original;
}

/**
 * Add a kit transcript to the stored results without running anything else: the kit run keeps
 * its checks, scores and renders, and the original run gets the capture's transcript beside it.
 * Returns the two runs, or null when there is no stored kit run to add it to.
 */
export function addTranscript(
  part: PartData,
  transcript: Transcript,
  file = resultsPath(part),
): { file: string; kit: Run; original?: Run } | null {
  if (!fs.existsSync(file)) return null;
  const stored = JSON.parse(fs.readFileSync(file, "utf8")) as { runs?: Run[] };
  const kit = stored.runs?.find((r) => r.against === "kit");
  if (!kit) return null;
  kit.screenReader = transcript;
  const at = stored.runs?.findIndex((r) => r.against === "original") ?? -1;
  const original = at < 0 ? undefined : withRecordedTranscript(part, stored.runs?.[at] as Run);
  if (original) stored.runs?.splice(at, 1, original);
  fs.writeFileSync(file, `${JSON.stringify(stored, null, 2)}\n`);
  return { file, kit, ...(original ? { original } : {}) };
}
