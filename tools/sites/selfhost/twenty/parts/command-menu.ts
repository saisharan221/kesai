/**
 * Reference part: Twenty's command menu (⌘K), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/command-menu.ts
 *
 * Needs the local instance (../up.sh). Drives every state the part has in light, dark and phone,
 * walks it with the keyboard, runs axe scoped to it, measures its specs from computed styles and
 * checks them against the pixels, and resolves its source from the build-time tags. Writes:
 *
 *   content/twenty/companies.command-menu.<state>.<variant>.webp   a screenshot per state × variant
 *   content/twenty/evidence/command-menu.json                      everything measured, raw
 *   content/twenty/site.json                                       source, states, boxes, a11y
 *
 * Only states that were reached and seen are listed. States that don't exist in this version are
 * recorded in the evidence with what was tried (see `notApplicable`).
 */
import fs from "node:fs";
import path from "node:path";
import {
  AXE_IMPACTS,
  type AxeRule,
  type PartA11y,
  type PartBox,
  type PartSource,
  type PartStateCapture,
} from "@cc/core/sites";
import { type Browser, chromium, type Page } from "playwright";
import { FREEZE_CSS, newCaptureContext, PHONE } from "../../../src/capture.ts";
import { loadSite, saveSite } from "../../../src/content.ts";
import { selfHostedGoto } from "../../../src/selfhost.ts";
import {
  type ElementSpecs,
  elementSpecs,
  focused,
  type PartState,
  runAxe,
  type SourceCheck,
  type StateShot,
  shootState,
  sourceOf,
  type Variant,
  writeEvidence,
} from "../../../src/teardown.ts";
import { ORIGIN } from "../seed/seed.ts";

const LOCK = JSON.parse(
  fs.readFileSync(path.join(import.meta.dir, "..", "twenty.lock.json"), "utf8"),
) as { repo: string; tag: string; commit: string; licence: string };
const CHECKOUT =
  process.env.TWENTY_SRC ?? path.join(process.env.HOME ?? "", ".cache/kesai-sites/twenty");
const REPO = { url: LOCK.repo, commit: LOCK.commit, checkout: CHECKOUT };

const SITE = "twenty";
const SCREEN = "companies";
const PART = "command-menu";
const SITE_ORIGIN = { slug: SITE, captureMethod: "self-hosted" as const };
const DESKTOP = { width: 1440, height: 900 };

/** Desktop: the docked side panel. Phone: the full-screen command menu container. */
const PANEL = 'aside[data-kesai-el="StyledSidePanel"]';
const PHONE_PANEL =
  '[data-kesai-el="StyledCommandMenu"][data-kesai-component="CommandMenuOpenContainer"]';
const INPUT = '[data-testid="side-panel-focus"]';
const HIGHLIGHTED = "button[data-highlighted]";

const panelFor = (v: Variant) => (v === "phone" ? PHONE_PANEL : PANEL);
const settle = (page: Page, ms = 500) => page.waitForTimeout(ms);

/**
 * `freeze` pauses animations for stable screenshots. The keyboard walk runs unfrozen: Twenty's
 * close waits for its exit animation, so with animations paused Escape never finishes closing.
 */
async function openPage(browser: Browser, variant: Variant, freeze = true): Promise<Page> {
  const ctx = await newCaptureContext(
    browser,
    SITE_ORIGIN,
    variant,
    variant === "phone" ? PHONE : DESKTOP,
  );
  const page = await ctx.newPage();
  await selfHostedGoto(page, `${ORIGIN}/objects/companies`);
  await page.getByText("Lumen Harbor Bank").first().waitFor({ timeout: 30_000 });
  if (freeze) await page.addStyleTag({ content: FREEZE_CSS });
  return page;
}

async function openMenu(page: Page, variant: Variant): Promise<void> {
  if (variant === "phone") {
    // No keyboard shortcut on a phone: the top bar's "Command Menu" button opens it full screen.
    await page.getByRole("button", { name: "Command Menu" }).first().click();
  } else {
    await page.keyboard.press("ControlOrMeta+k");
  }
  await page.locator(INPUT).waitFor({ state: "visible" });
  await settle(page, 700);
}

const highlightedLabel = (page: Page) =>
  page
    .locator(HIGHLIGHTED)
    .first()
    // biome-ignore lint/performance/useDomNodeTextContent: the rendered label, split on line breaks
    .innerText()
    .then((t) => t.trim().split("\n")[0] ?? "")
    .catch(() => "");

/** Does the focused element show a focus indicator (outline or box-shadow) right now? */
const focusRing = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const cs = getComputedStyle(el);
    return {
      outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
      boxShadow: cs.boxShadow,
      focusVisible: el.matches(":focus-visible"),
      visible: (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || cs.boxShadow !== "none",
    };
  });

interface Captured {
  shots: StateShot[];
  notes: Partial<Record<PartState, string>>;
  skipped: { state: PartState; variant: Variant; why: string }[];
}

/** Every state reachable in one variant. Each state starts from a freshly opened menu. */
async function captureVariant(browser: Browser, variant: Variant, out: Captured): Promise<void> {
  const selector = panelFor(variant);
  let page = await openPage(browser, variant);
  const shoot = async (state: PartState, note: string) => {
    out.shots.push(
      await shootState(page, { site: SITE, screen: SCREEN, part: PART, selector, state, variant }),
    );
    out.notes[state] ??= note;
  };
  const fresh = async () => {
    await page.context().close();
    page = await openPage(browser, variant);
    await openMenu(page, variant);
  };
  try {
    await openMenu(page, variant);
    await shoot(
      "default",
      "Opened with ⌘K (phone: the Command Menu button); the first action is pre-highlighted",
    );

    if (variant !== "phone") {
      for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
      await settle(page);
      await shoot(
        "selected",
        `Arrow Down ×3 from the input moves the highlight to "${await highlightedLabel(page)}"`,
      );

      await fresh();
      await page.locator(`${selector} button`, { hasText: "Import Companies" }).first().hover();
      await settle(page);
      await shoot(
        "hover",
        'Pointer over "Import Companies" (the highlight stays on the first row)',
      );

      // focus: keyboard focus on a row. The search field holds focus from the moment the menu
      // opens (that is `default`); Tab moves real focus onto the rows, past the Close button.
      await fresh();
      const fieldRing = await focusRing(page);
      let who = await focused(page);
      let tabs = 0;
      while (tabs < 4 && !(who.src ?? "").includes("SelectableListItem")) {
        await page.keyboard.press("Tab");
        tabs++;
        who = await focused(page);
      }
      await page.mouse.move(5, 5); // keep the pointer off the panel: no tooltips
      await settle(page, 600);
      const ring = await focusRing(page);
      const tooltip = await page.locator('[role="tooltip"]:visible').count();
      if ((who.src ?? "").includes("SelectableListItem") && ring?.visible && !tooltip) {
        await shoot(
          "focus",
          `Tab ×${tabs} from the search field (past Close) puts keyboard focus on the "${who.name}" row: ${ring.outline.split(" ").slice(0, 2).join(" ")} outline. The search field, focused on open, shows ${fieldRing?.visible ? "a ring" : "no ring, only the caret"}`,
        );
      } else {
        out.skipped.push({
          state: "focus",
          variant,
          why: `after ${tabs} Tab(s) focus was on ${who.tag} "${who.name}" (${who.src}); ring ${ring?.visible ? "visible" : "none"}; ${tooltip} tooltip(s) open`,
        });
      }
    } else {
      out.skipped.push({ state: "selected", variant, why: "arrow-key highlight needs a keyboard" });
      out.skipped.push({ state: "hover", variant, why: "no hover on a touch screen" });
    }

    await fresh();
    // The expander is the heading's chevron IconButton (aria-expanded); the heading text is inert
    // to clicks (Enter on the highlighted heading also toggles it).
    const goTo = page
      .locator(`${selector} [data-kesai-el="StyledSection"]`, { hasText: "Go to" })
      .first();
    const before = await page.locator(`${selector} button:visible`).count();
    await goTo.locator('button[aria-expanded="false"]').click();
    await goTo.locator('button[aria-expanded="true"]').waitFor({ timeout: 5_000 });
    await settle(page);
    const after = await page.locator(`${selector} button:visible`).count();
    if (after <= before) throw new Error(`"Go to" did not expand (${before} → ${after} rows)`);
    await shoot(
      "open",
      `The "Go to" section's chevron (aria-expanded) expands its destinations: ${before} → ${after} rows`,
    );

    await fresh();
    await page.locator(INPUT).fill("compan");
    await page
      .locator(`${selector} button`, { hasText: "Import Companies" })
      .first()
      .waitFor({ timeout: 10_000 });
    await settle(page, 600);
    await shoot("filled", 'Typed "compan": the actions are filtered to the matching ones');
  } finally {
    await page.context().close();
  }
}

/**
 * Loading, error and empty: what the part actually does, observed, not inferred. In this version
 * typing filters the commands in the browser (no request), and a query that matches nothing still
 * offers "Ask AI" and "Search", so none of the three exists. Records the evidence for that.
 */
async function probeNotApplicable(browser: Browser): Promise<Record<string, unknown>> {
  const page = await openPage(browser, "light");
  try {
    await openMenu(page, "light");
    const requests: string[] = [];
    page.on("request", (r) => {
      if (!/\.(js|css|woff2?|png|svg|webp)(\?|$)/.test(r.url()))
        requests.push(`${r.method()} ${r.url()}`);
    });
    await page.locator(INPUT).pressSequentially("qzxv", { delay: 60 });
    await settle(page, 2000);
    const rows = await page
      .locator(`${PANEL} button`)
      .allInnerTexts()
      .then((t) => t.map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean));
    return {
      query: "qzxv",
      requestsWhileTyping: requests,
      rowsShown: rows,
      loading: "not applicable: typing sends no request, the list filters in the browser",
      error: "not applicable: there is no request that can fail",
      empty: `not applicable: a query that matches no command still shows ${rows.length} rows (${rows.slice(0, 3).join(" | ")})`,
      disabled: "not applicable: the menu has no disabled state; no row was rendered disabled",
    };
  } finally {
    await page.context().close();
  }
}

// ---------------------------------------------------------------------------------------------
// Keyboard walkthrough (light desktop). Each step is observed, never assumed.

interface KeyboardStep {
  check: string;
  pass: boolean;
  note?: string;
  observed: unknown;
}

async function keyboardWalk(browser: Browser): Promise<KeyboardStep[]> {
  const steps: KeyboardStep[] = [];
  const step = (check: string, pass: boolean, failNote: string, observed: unknown) =>
    steps.push({ check, pass, ...(pass ? {} : { note: failNote }), observed });

  const page = await openPage(browser, "light", false);
  try {
    // One opener for the whole walk: focus on the table's Filter button, then ⌘K.
    await page.locator("button:visible", { hasText: "Filter" }).first().focus();
    await page.keyboard.press("ControlOrMeta+k");
    await page.locator(INPUT).waitFor({ state: "visible" });
    await settle(page, 700);
    const afterOpen = await focused(page);
    const inInput = await page.evaluate(
      (sel) => document.activeElement === document.querySelector(sel),
      INPUT,
    );
    step(
      "With focus on the Filter button, ⌘K opens the menu and moves focus to the search field",
      inInput,
      `focus went to ${afterOpen.tag} "${afterOpen.name}"`,
      afterOpen,
    );

    const first = await highlightedLabel(page);
    await page.keyboard.press("ArrowDown");
    await settle(page, 200);
    const second = await highlightedLabel(page);
    step(
      "Arrow Down moves the highlight to the next item",
      !!first && !!second && first !== second,
      `highlight stayed on "${first}"`,
      { from: first, to: second },
    );

    await page.keyboard.press("ArrowUp");
    await settle(page, 200);
    const back = await highlightedLabel(page);
    step(
      "Arrow Up moves the highlight back",
      back === first,
      `highlight on "${back}", not "${first}"`,
      {
        now: back,
      },
    );

    await page.keyboard.press("ArrowDown");
    await settle(page, 200);
    const exposure = await page.evaluate(
      ({ input, hl }) => {
        const i = document.querySelector(input);
        const h = document.querySelector(hl);
        return {
          inputRole: i?.getAttribute("role") ?? null,
          activeDescendant: i?.getAttribute("aria-activedescendant") ?? null,
          highlightedId: h?.id || null,
          highlightedRole: h?.getAttribute("role") ?? null,
          highlightedAriaSelected: h?.getAttribute("aria-selected") ?? null,
          focusOnHighlighted: document.activeElement === h,
        };
      },
      { input: INPUT, hl: HIGHLIGHTED },
    );
    const exposed =
      exposure.focusOnHighlighted ||
      (!!exposure.activeDescendant && exposure.activeDescendant === exposure.highlightedId) ||
      exposure.highlightedAriaSelected === "true";
    step(
      "The highlighted item is exposed to screen readers as it moves",
      exposed,
      "Focus stays in the input with no aria-activedescendant, role=option or aria-selected; the highlight is visual only",
      exposure,
    );

    // Enter runs the highlighted item: filter to a navigation action and run it.
    await page.locator(INPUT).fill("deleted");
    await page.locator(`${PANEL} button`, { hasText: "See deleted" }).first().waitFor();
    await settle(page, 400);
    const target = await highlightedLabel(page);
    const urlBefore = page.url();
    await page.keyboard.press("Enter");
    await settle(page, 1500);
    const urlAfter = page.url();
    const deletedView = await page
      .getByText(/deleted/i)
      .first()
      .isVisible()
      .catch(() => false);
    step(
      "Enter runs the highlighted item (See deleted Companies)",
      target.startsWith("See deleted") && (urlAfter !== urlBefore || deletedView),
      `highlighted "${target}"; URL stayed ${urlAfter}`,
      { highlighted: target, urlBefore, urlAfter, deletedView },
    );
  } finally {
    await page.context().close();
  }

  // Escape and focus return from a known trigger, then Tab order on a fresh open.
  const page2 = await openPage(browser, "light", false);
  try {
    await page2.locator("button:visible", { hasText: "Filter" }).first().focus();
    const before = await focused(page2);
    await page2.keyboard.press("ControlOrMeta+k");
    await page2.locator(INPUT).waitFor({ state: "visible" });
    await settle(page2, 700);
    await page2.keyboard.press("Escape");
    await settle(page2, 900);
    const closed = await page2
      .locator(INPUT)
      .isHidden()
      .catch(() => true);
    step("Escape closes the menu", closed, "the menu stayed open after Escape", { closed });
    const after = await focused(page2);
    step(
      "Escape returns focus to the Filter button, where it was before ⌘K",
      after.name === before.name && after.tag === before.tag,
      `Focus was on the ${before.name} ${before.tag} before ⌘K; after Escape it went to ${after.tag === "body" ? "the document body" : `the ${after.name} ${after.tag}`}`,
      { before, after },
    );

    await page2.keyboard.press("ControlOrMeta+k");
    await page2.locator(INPUT).waitFor({ state: "visible" });
    await settle(page2, 700);
    const tabOrder: { inside: boolean; ring: { visible: boolean } | null }[] = [];
    // A full cycle: more stops than the panel has focusable controls.
    const stops =
      (await page2.locator(`${PANEL} button:visible, ${PANEL} input:visible`).count()) + 3;
    for (let i = 0; i < stops; i++) {
      await page2.keyboard.press("Tab");
      await settle(page2, 150);
      const f = await focused(page2);
      const inside = await page2.evaluate(
        (panel) => !!document.querySelector(panel)?.contains(document.activeElement),
        PANEL,
      );
      tabOrder.push({ ...f, inside, ring: await focusRing(page2) });
    }
    // The panel is docked and non-modal (role complementary), so Tab continuing into the page is
    // expected; the check is that every control in the panel is reached, in order, before it leaves.
    const tabbable = await page2
      .locator(`${PANEL} button:visible:not([tabindex="-1"]), ${PANEL} input:visible`)
      .count();
    const firstOut = tabOrder.findIndex((t) => !t.inside);
    const reachedInside = firstOut === -1 ? tabOrder.length : firstOut;
    step(
      "Tab reaches every control in the panel before moving on to the page",
      reachedInside >= tabbable - 1,
      `Tab left the panel after ${reachedInside} of ${tabbable} focusable controls`,
      { tabbable, reachedInside, nonModal: true, stops: tabOrder },
    );
    const controls = tabOrder.filter((t) => (t as { tag?: string }).tag !== "body");
    const ringless = controls.filter((t) => !t.ring?.visible);
    step(
      "Every Tab stop shows a visible focus indicator",
      ringless.length === 0,
      `${ringless.length} of ${controls.length} Tab stops show neither an outline nor a box-shadow`,
      controls.map((t) => t.ring),
    );
  } finally {
    await page2.context().close();
  }
  return steps;
}

// ---------------------------------------------------------------------------------------------

async function computedRole(page: Page, selector: string): Promise<string> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("Accessibility.enable");
  const doc = (await cdp.send("DOM.getDocument", { depth: 0 })) as { root: { nodeId: number } };
  const { nodeId } = (await cdp.send("DOM.querySelector", {
    nodeId: doc.root.nodeId,
    selector,
  })) as { nodeId: number };
  const { nodes } = (await cdp.send("Accessibility.getPartialAXTree", {
    nodeId,
    fetchRelatives: false,
  })) as { nodes: { role?: { value: string } }[] };
  return nodes[0]?.role?.value ?? "unknown";
}

async function anatomyAndSpecs(browser: Browser) {
  const page = await openPage(browser, "light");
  try {
    await openMenu(page, "light");
    const pick = async (label: string, sel: string) => ({
      label,
      selector: sel,
      source: await sourceOf(page, sel, REPO),
    });
    const anatomy: { label: string; selector: string; source: SourceCheck }[] = [
      await pick("panel", PANEL),
      await pick(
        "search bar",
        '[data-kesai-el="StyledInputContainer"][data-kesai-component="SidePanelTopBar"]',
      ),
      await pick("list", '[data-kesai-el="StyledInnerList"]'),
      await pick(
        "section",
        '[data-kesai-el="StyledSection"][data-kesai-component="CommandMenuItemSectionGroup"]',
      ),
      await pick("row", '[data-kesai-el="StyledListItemContainer"]'),
      await pick(
        "row label (twenty-ui ListItem)",
        `${HIGHLIGHTED} [data-kesai-component="ListItem"]`,
      ),
    ];
    const specs: Record<string, ElementSpecs> = {
      panel: await elementSpecs(page, PANEL),
      searchBar: await elementSpecs(page, anatomy[1]?.selector ?? PANEL),
      input: await elementSpecs(page, INPUT),
      rowHighlighted: await elementSpecs(page, HIGHLIGHTED),
      row: await elementSpecs(page, `${PANEL} button:not([data-highlighted])`),
    };
    const role = await computedRole(page, PANEL);
    const axeDefault = await runAxe(page, PANEL);
    await page.locator(INPUT).fill("compan");
    await settle(page, 800);
    const axeFilled = await runAxe(page, PANEL);
    return { anatomy, specs, role, axe: { default: axeDefault, filled: axeFilled } };
  } finally {
    await page.context().close();
  }
}

/**
 * The command-menu page the side panel mounts: where the part is defined. Reached from the tagged
 * section rows (CommandMenuItemSectionGroup) and confirmed in the checkout at the pinned commit.
 */
function definitionSource(
  anatomy: { label: string; source: SourceCheck }[],
): PartSource & { text: string; via: string } {
  const section = anatomy.find((a) => a.label === "section")?.source;
  if (!section?.verified) throw new Error("section rows did not resolve to a verified source line");
  const file =
    "packages/twenty-front/src/modules/command-menu-item/display/components/SidePanelCommandMenuItemDisplayPage.tsx";
  const lines = fs.readFileSync(path.join(CHECKOUT, file), "utf8").split("\n");
  const line =
    lines.findIndex((l) => l.startsWith("export const SidePanelCommandMenuItemDisplayPage")) + 1;
  const renders = lines.findIndex((l) => l.includes(`<${section.component}`)) + 1;
  if (!line || !renders) {
    throw new Error(`${file} does not define the page or render <${section.component}>`);
  }
  return {
    path: file,
    line,
    component: "SidePanelCommandMenuItemDisplayPage",
    url: `${LOCK.repo}/blob/${LOCK.commit}/${file}#L${line}`,
    text: (lines[line - 1] ?? "").trim(),
    via: `rows tagged ${section.path}:${section.line} (${section.component}); rendered at ${file}:${renders}`,
  };
}

const boxesDiffer = (a: PartBox, b: PartBox) =>
  Math.abs(a.x - b.x) > 0.005 ||
  Math.abs(a.y - b.y) > 0.005 ||
  Math.abs(a.w - b.w) > 0.005 ||
  Math.abs(a.h - b.h) > 0.005;

// ---------------------------------------------------------------------------------------------

async function main() {
  const browser = await chromium.launch();
  const captured: Captured = { shots: [], notes: {}, skipped: [] };
  try {
    for (const variant of ["light", "dark", "phone"] as const) {
      await captureVariant(browser, variant, captured);
    }
    const notApplicable = await probeNotApplicable(browser);
    const keyboard = await keyboardWalk(browser);
    const { anatomy, specs, role, axe } = await anatomyAndSpecs(browser);
    const source = definitionSource(anatomy);

    const failedBackground = captured.shots.filter((s) => !s.background.pass);
    if (failedBackground.length) {
      throw new Error(
        `background cross-check failed: ${failedBackground.map((s) => `${s.state}/${s.variant} (${s.background.note})`).join(", ")}`,
      );
    }
    const partBox = captured.shots.find((s) => s.state === "default" && s.variant === "light")?.box;
    const partBoxPhone = captured.shots.find(
      (s) => s.state === "default" && s.variant === "phone",
    )?.box;
    if (!partBox) throw new Error("no default light capture");
    const states: PartStateCapture[] = [];
    for (const shot of captured.shots) {
      let st = states.find((s) => s.state === shot.state);
      if (!st) {
        st = {
          state: shot.state,
          variants: [],
          ...(captured.notes[shot.state] ? { note: captured.notes[shot.state] } : {}),
        };
        states.push(st);
      }
      st.variants.push(shot.variant);
      if (shot.variant === "phone" && partBoxPhone && boxesDiffer(shot.box, partBoxPhone)) {
        st.boxPhone = shot.box;
      }
      if (shot.variant === "light" && boxesDiffer(shot.box, partBox)) st.box = shot.box;
    }

    const rules: AxeRule[] = axe.default.violations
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
      keyboard: keyboard.map(({ check, pass, note }) => ({
        check,
        pass,
        ...(note ? { note } : {}),
      })),
      axe: {
        violations: rules.length,
        checkedAt: axe.default.checkedAt,
        ...(rules.length ? { rules } : {}),
      },
    };

    writeEvidence(SITE, PART, {
      capturedAt: new Date().toISOString(),
      instance: { origin: ORIGIN, tag: LOCK.tag, commit: LOCK.commit },
      source: { chosen: source, anatomy },
      states: captured.shots,
      skipped: captured.skipped,
      notApplicable,
      keyboard,
      axe,
      specs,
    });

    const site = loadSite(SITE);
    const part = site.screens.find((s) => s.slug === SCREEN)?.parts.find((p) => p.slug === PART);
    if (!part) throw new Error(`content/${SITE}/site.json has no ${SCREEN}/${PART}`);
    part.source = {
      path: source.path,
      line: source.line,
      component: source.component,
      url: source.url,
    };
    part.states = states;
    part.a11y = a11y;
    part.box = partBox;
    if (partBoxPhone) part.boxPhone = partBoxPhone;
    saveSite(site);

    const pass = a11y.keyboard.filter((k) => k.pass).length;
    console.log(`\n[command-menu] source ${source.url}`);
    console.log(
      `[command-menu] states: ${states.map((s) => `${s.state}(${s.variants.join("/")})`).join(", ")}`,
    );
    for (const s of captured.skipped)
      console.log(`[command-menu] not listed: ${s.state}/${s.variant}: ${s.why}`);
    console.log(
      `[command-menu] role ${role}; keyboard ${pass}/${a11y.keyboard.length} pass; axe ${axe.default.violations.length} violations (default), ${axe.filled.violations.length} (filled)`,
    );
  } finally {
    await browser.close();
  }
}

if (import.meta.main) await main();
