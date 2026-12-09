// ?state=<state>: put a demo in one of the states the capture recorded for its part (default,
// open, selected, hover, focus, filled), so the web page's "See it" shows the kit the way the
// original was shot. Each state is a few DOM steps run once the part has rendered.
//
// hover can't be forced from script, so every `:hover` rule in the page's stylesheets is copied
// as a `[data-kesai-hover]` rule and the target gets that attribute (no pointer events are sent,
// so JS-driven highlights stay where they are, as in the capture).

type Find = () => Element | null | undefined;
type Step =
  /** With `select`: also select the field's text, as a capture of a focused, filled input. */
  | { focus: Find; select?: boolean }
  | { hover: Find }
  /**
   * Pointer events on the target, for a highlight that JS keeps (Base UI's list rows): at its
   * centre, or `at` [x, y] from its top-left (a bar on a canvas), after `delay` ms.
   */
  | { point: Find; at?: [number, number]; delay?: number }
  /** With `until`: skip the click when `until` already finds something (a toggle, or a step a
   * second run of applyState would repeat, as React's StrictMode does in development). */
  | { click: Find; until?: Find }
  /** Press `code` until `until` finds something (at most 20 times). */
  | { key: Find; code: string; until: Find }
  | { type: Find; text: string }
  /** A pointer stroke across `draw`, through points given as fractions of its box. */
  | { draw: Find; path: [number, number][] }
  /** Mark <html> data-kesai-hold, so the demo holds back what it would load next. */
  | { hold: Find };

const q = (sel: string) => () => document.querySelector(sel);
/** The first element matching `sel` whose text (or aria-label) contains `text`. */
const withText = (sel: string, text: string) => () =>
  [...document.querySelectorAll(sel)].find((el) =>
    `${el.getAttribute("aria-label") ?? ""} ${el.textContent ?? ""}`.includes(text),
  );
const radio = (label: string) => q(`[data-kesai-part="toolbar"] input[aria-label="${label}"]`);
/** The tool's icon box (the radio's next sibling), which carries the hover style. */
const radioIcon = (label: string) => () => radio(label)()?.nextElementSibling;
const dayIn = (month: number, day: RegExp) => () =>
  [
    ...(document
      .querySelectorAll('[data-kesai-part] table[role="grid"]')
      [month]?.querySelectorAll(".rdp-day:not(.rdp-hidden) button") ?? []),
  ].find((b) => day.test(b.getAttribute("aria-label") ?? ""));

const INPUT = q("[data-kesai-input]");
const RECIPIENTS = '[data-kesai-part="recipients-editor"]';
/** The n-th recipient row's input (0-based row; `field` is the placeholder, Email or Name). */
const recipientInput = (n: number, field: string) => () =>
  document
    .querySelectorAll(`${RECIPIENTS} [data-kesai-item]`)
    [n]?.querySelector(`input[placeholder="${field}"]`);
/** The control a kit marks for a state with data-kesai-target. */
const TARGET = (state: string) => q(`[data-kesai-part] [data-kesai-target~="${state}"]`);
const TABLE = '[data-kesai-part="record-table"]';
const DRAWER = '[data-kesai-part="navigation-drawer"]';
const BOARD = '[data-kesai-part="kanban-board"]';
const FIELDS = '[data-kesai-part="record-fields"]';
/** A field's value (its <dd>), by the label in its row. */
const fieldValue = (label: string) => () =>
  [...document.querySelectorAll(`${FIELDS} [data-kesai-item]`)].find((dd) =>
    dd.parentElement?.querySelector("dt")?.textContent?.includes(label),
  );
/** Open a field's editor; run again, it clicks the open editor instead (a no-op). */
const openField = (label: string) => () =>
  fieldValue(label)()?.querySelector(".trf-editor") ?? fieldValue(label)()?.querySelector("button");
const firstCard = () => document.querySelector(`${BOARD} [data-kesai-item]`);

export const STATES: Record<string, Record<string, Step[]>> = {
  "appsmith/app-cards": { hover: [{ hover: TARGET("hover") }] },
  "appsmith/widget-tree": { hover: [{ hover: TARGET("hover") }] },
  "appsmith/new-query": { hover: [{ hover: TARGET("hover") }] },
  "appsmith/invite-modal": { hover: [{ hover: TARGET("hover") }] },
  "appsmith/query-tabs": { hover: [{ hover: TARGET("hover") }] },
  "appsmith/omnibar": { filled: [{ type: INPUT, text: "table" }] },
  "triggerdev/more-filters": { hover: [{ hover: TARGET("hover") }] },
  "triggerdev/environment-switcher": { hover: [{ hover: TARGET("hover") }] },
  "triggerdev/project-switcher": { hover: [{ hover: TARGET("hover") }] },
  "triggerdev/side-menu": { hover: [{ hover: TARGET("hover") }] },
  "triggerdev/env-vars-table": { hover: [{ hover: TARGET("hover") }] },
  "triggerdev/runs-table": { hover: [{ hover: TARGET("hover") }] },
  "triggerdev/trace-view": { hover: [{ hover: TARGET("hover") }] },
  "twenty/command-menu": {
    selected: [
      {
        key: INPUT,
        code: "ArrowDown",
        until: withText('[data-kesai-item][data-selected="true"]', "Import Companies"),
      },
    ],
    hover: [{ hover: withText("[data-kesai-item]", "Import Companies") }],
    focus: [{ focus: withText("[data-kesai-item]", "Export View") }],
    open: [{ click: q("[data-kesai-expand]") }],
    filled: [{ type: INPUT, text: "compan" }],
  },
  "twenty/filter-menu": {
    hover: [{ hover: q('[data-kesai-part="filter-menu"] [data-kesai-item]:nth-child(3)') }],
    focus: [
      {
        key: INPUT,
        code: "ArrowDown",
        until: withText('[data-kesai-item][data-highlighted="true"]', "Created by"),
      },
    ],
    filled: [{ type: INPUT, text: "dom" }],
    empty: [{ type: INPUT, text: "zzz" }],
  },
  "twenty/record-table": {
    hover: [{ hover: q(`${TABLE} tbody tr:nth-child(3) [data-kesai-item]`) }],
    // :not(:checked), so running the steps again doesn't uncheck the rows.
    selected: [
      { click: q(`${TABLE} input[aria-label="Select Lumen Harbor Bank"]:not(:checked)`) },
      { click: q(`${TABLE} input[aria-label="Select Aurora Kiln Ceramics"]:not(:checked)`) },
    ],
    focus: [
      { click: withText(`${TABLE} [data-kesai-item]`, "Aarhus") },
      {
        key: withText(`${TABLE} [data-kesai-item]`, "Aarhus"),
        code: "ArrowLeft",
        until: q('[data-kesai-item][data-highlighted][data-col="linkedin"]'),
      },
    ],
  },
  "twenty/navigation-drawer": {
    hover: [{ hover: withText(`${DRAWER} [data-kesai-item]`, "People") }],
    focus: [{ focus: withText(`${DRAWER} [data-kesai-item]`, "Companies") }],
    // A click (not Enter): opening Automations also makes Workflows current. Run again, the
    // step clicks Workflows itself, so it never closes the group.
    open: [
      {
        click: () =>
          document.querySelector(`${DRAWER} a[href="#workflows"]`) ??
          withText(`${DRAWER} [data-kesai-expand]`, "Automations")(),
      },
    ],
  },
  "twenty/kanban-board": {
    // The pointer sat over the card's close date, which gets its grey pill too.
    hover: [
      {
        hover: () =>
          withText(`${BOARD} [data-kesai-item]`, "Quartzline")()?.querySelectorAll(".tkb-value")[2],
      },
    ],
    focus: [{ focus: firstCard }],
    // Run again, these click something inert instead of undoing themselves.
    selected: [
      {
        click: () => {
          const box = firstCard()?.querySelector('[role="checkbox"]');
          return box?.getAttribute("aria-checked") === "true" ? firstCard() : box;
        },
      },
    ],
    open: [
      {
        click: () =>
          document.querySelector(`${BOARD} [role="menu"]`) ??
          document.querySelector(`${BOARD} [data-kesai-expand]`),
      },
    ],
  },
  "twenty/record-fields": {
    hover: [{ hover: fieldValue("Address") }],
    focus: [{ focus: withText(`${FIELDS} [data-kesai-expand]`, "Contact") }],
    open: [{ click: openField("Address") }],
    filled: [
      { click: openField("Linkedin") },
      {
        type: () => fieldValue("Linkedin")()?.querySelector("input"),
        text: "linkedin.com/company/lumen-harbor",
      },
    ],
  },
  "excalidraw/help-dialog": {
    focus: [{ focus: withText("[data-kesai-part] a", "Found an issue") }],
    hover: [{ hover: withText("[data-kesai-part] a", "Documentation") }],
  },
  "excalidraw/colour-picker": {
    hover: [{ hover: q('[data-kesai-part="colour-picker"] [data-kesai-item]:nth-child(3)') }],
    selected: [
      {
        key: q('[data-kesai-part="colour-picker"] [data-kesai-item][aria-pressed="true"]'),
        code: "ArrowRight",
        until: q(
          '[data-kesai-part="colour-picker"] [data-testid="color-bronze"][aria-pressed="true"]',
        ),
      },
    ],
    filled: [{ type: q('[data-kesai-part="colour-picker"] input'), text: "4c6ef5" }],
  },
  "excalidraw/toolbar": {
    selected: [{ click: radio("Rectangle") }],
    hover: [{ hover: radioIcon("Ellipse") }],
    focus: [{ focus: q('[data-kesai-part="toolbar"] input[type="radio"]:checked') }],
  },
  "medusa/command-bar": {
    hover: [{ hover: q('[data-kesai-part="command-bar"] [data-kesai-item]') }],
    focus: [{ focus: q('[data-kesai-part="command-bar"] [data-kesai-item]') }],
  },
  "medusa/create-product": {
    hover: [{ hover: q('[data-kesai-part="create-product"] button[aria-label="Close"]') }],
    focus: [{ focus: q('[data-kesai-part="create-product"] button[aria-label="Close"]') }],
    filled: [
      { type: q('[data-kesai-part="create-product"] input[name="title"]'), text: "Rowan Napkins" },
    ],
  },
  "medusa/filter-menu": {
    hover: [{ hover: withText('[data-kesai-part="filter-menu"] [data-kesai-item]', "Status") }],
  },
  "medusa/prompt-dialog": {
    hover: [{ hover: withText("[data-kesai-part] button", "Cancel") }],
    focus: [{ focus: withText("[data-kesai-part] button", "Delete") }],
  },
  "medusa/search": {
    selected: [
      {
        key: INPUT,
        code: "ArrowDown",
        until: withText('[data-kesai-item][data-selected="true"]', "Customer Groups"),
      },
    ],
    hover: [{ hover: withText("[data-kesai-item]", "Customer Groups") }],
    filled: [{ type: INPUT, text: "ashby" }],
  },
  "medusa/date-filter": {
    hover: [
      { hover: withText('[data-kesai-part="date-filter"] [data-kesai-item]', "Last 30 days") },
    ],
    selected: [
      { click: withText('[data-kesai-part="date-filter"] [data-kesai-item]', "Last 7 days") },
    ],
    open: [{ click: withText('[data-kesai-part="date-filter"] [data-kesai-item]', "Custom") }],
  },
  "medusa/order-summary": {
    open: [{ click: q('[data-kesai-part="order-summary"] [data-kesai-expand]') }],
  },
  "medusa/order-timeline": {
    hover: [{ hover: q('[data-kesai-part="order-timeline"] [data-kesai-item]') }],
    focus: [{ focus: q('[data-kesai-part="order-timeline"] [data-kesai-expand]') }],
    open: [{ click: q('[data-kesai-part="order-timeline"] [data-kesai-expand]') }],
  },
  "medusa/sidebar": {
    focus: [{ focus: withText('[data-kesai-part="sidebar"] [data-kesai-item]', "Orders") }],
  },
  "plane/kanban-board": {
    hover: [{ hover: withText("[data-kesai-item]", "ORB-17") }],
    focus: [{ focus: q('[data-kesai-item][data-value="ORB-17"] .kkb-card-link') }],
  },
  "documenso/recipients-editor": {
    hover: [{ hover: q(`${RECIPIENTS} [data-kesai-target~="hover"]`) }],
    focus: [{ focus: q(`${RECIPIENTS} [data-kesai-target~="focus"]`) }],
    open: [
      {
        click: q(`${RECIPIENTS} [data-kesai-target~="open"]`),
        until: q(`${RECIPIENTS} [role="listbox"]`),
      },
    ],
    filled: [
      {
        click: q(`${RECIPIENTS} [data-kesai-add]`),
        until: () => document.querySelectorAll(`${RECIPIENTS} [data-kesai-item]`)[4],
      },
      { type: recipientInput(3, "Email"), text: "rui@achterberg.example" },
      { type: recipientInput(3, "Name"), text: "Rui Achterberg" },
    ],
  },
  "documenso/documents-table": {
    hover: [{ hover: q('[data-kesai-part="documents-table"] [data-kesai-target~="hover"]') }],
    focus: [{ focus: q('[data-kesai-part="documents-table"] [data-kesai-target~="focus"]') }],
    // Only an unticked box: the state may run twice (React StrictMode) and must not untick.
    selected: [1, 2].map((n) => ({
      click: q(
        `[data-kesai-part="documents-table"] tbody tr:nth-child(${n}) [role="checkbox"][aria-checked="false"]`,
      ),
    })),
  },

  "documenso/send-dialog": {
    focus: [
      { focus: q('[data-kesai-part="send-dialog"] [data-kesai-target~="focus"]'), select: true },
    ],
  },
  "documenso/command-menu": {
    filled: [{ type: q('[data-kesai-part="command-menu"] [data-kesai-input]'), text: "lease" }],
  },
  "umami/website-switcher": {
    hover: [{ point: q("[data-kesai-part] [data-kesai-item]") }],
    filled: [{ type: INPUT, text: "fern" }],
    empty: [{ type: INPUT, text: "zzz" }],
  },
  "umami/date-filter": {
    // Last 7 days, the fourth preset.
    hover: [{ point: () => document.querySelectorAll("[data-kesai-part] [data-kesai-item]")[3] }],
  },
  "umami/filter-bar": {
    hover: [
      {
        hover: () =>
          withText('[data-kesai-part="filter-bar"] [data-kesai-item]', "Path")()?.querySelector(
            "[data-kesai-remove]",
          ),
      },
    ],
    focus: [{ focus: q('[data-kesai-part="filter-bar"] [data-kesai-save]') }],
  },
  "umami/website-settings": {
    focus: [{ focus: q('[data-kesai-part="website-settings"] input[name="name"]') }],
    // Name emptied, then the form submitted as Enter in the field does: Required shows under it.
    error: [
      { type: q('[data-kesai-part="website-settings"] input[name="name"]'), text: "" },
      { click: q('[data-kesai-part="website-settings"] button[type="submit"]') },
    ],
  },
  "umami/world-map": {
    // Germany: the 41st country path. Pointer events place the tooltip, as a real pointer does.
    hover: [
      {
        point: () =>
          document.querySelectorAll('[data-kesai-part="world-map"] [data-kesai-item]')[40],
      },
    ],
  },
  "umami/pageviews-chart": {
    // The 10 AM bar's Views, above its Visitors, where the capture's pointer was; once the bars
    // have grown in (300ms).
    hover: [{ point: q('[data-kesai-part="pageviews-chart"] canvas'), at: [140, 60], delay: 700 }],
  },
  "umami/metrics-bar": {
    hover: [
      {
        hover: () =>
          withText('[data-kesai-part="metrics-bar"] [data-kesai-item]', "Views")()?.querySelector(
            "[data-kesai-change]",
          ),
      },
    ],
    // The demo holds its stats back for ?state=loading from the start.
    loading: [],
  },
  "umami/pages-table": {
    hover: [{ hover: q('[data-kesai-part="pages-table"] [data-kesai-item]:nth-child(2)') }],
    focus: [
      {
        key: withText('[data-kesai-part="pages-table"] [role="tab"]', "Path"),
        code: "ArrowRight",
        until: () =>
          document.activeElement?.matches('[role="tab"]') &&
          document.activeElement.textContent === "URL"
            ? document.activeElement
            : null,
      },
    ],
    selected: [{ click: withText('[data-kesai-part="pages-table"] [role="tab"]', "Entry page") }],
    loading: [
      { hold: () => document.documentElement },
      { click: withText('[data-kesai-part="pages-table"] [role="tab"]', "Exit page") },
    ],
  },
  "umami/date-range": {
    hover: [{ hover: dayIn(0, /\b10th\b/) }],
    focus: [{ focus: q('[data-kesai-part] .rdp-day button[tabindex="0"]') }],
    selected: [{ click: dayIn(0, /\b10th\b/) }, { click: dayIn(0, /\b20th\b/) }],
  },
  "docmost/page-tree": {
    hover: [
      { hover: withText('[data-kesai-part="page-tree"] [data-kesai-item]', "Radio procedure") },
    ],
  },
  "docmost/formatting-toolbar": {
    hover: [{ hover: TARGET("hover") }],
  },
  "docmost/members-table": {
    hover: [{ hover: withText('[data-kesai-part="members-table"] [data-kesai-item]', "Rafe") }],
  },
  "docmost/comment-thread": {
    focus: [{ focus: TARGET("focus") }],
  },
  "calcom/booker": {
    hover: [{ hover: q('[data-kesai-part="booker"] [data-kesai-day="2026-12-09"]') }],
    focus: [{ focus: q('[data-kesai-part="booker"] [data-kesai-day][tabindex="0"]') }],
    selected: [{ click: q('[data-kesai-part="booker"] [data-kesai-day="2026-12-10"]') }],
  },
  "calcom/weekly-schedule": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
    selected: [{ click: TARGET("selected") }],
    open: [{ click: TARGET("open") }],
    filled: [{ click: TARGET("filled") }],
  },
  "calcom/date-override": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
    selected: [{ click: TARGET("selected") }],
  },
  "calcom/command-menu": {
    // The kit highlights a pointed-at row from pointer events, which a script can't fake:
    // clicking the target row (marked for "selected") only highlights it.
    hover: [{ click: TARGET("selected") }],
    selected: [
      {
        key: INPUT,
        code: "ArrowDown",
        until: withText('[data-kesai-item][aria-selected="true"]', "Ines Calloway"),
      },
    ],
    filled: [{ type: INPUT, text: "avail" }],
  },
  "docmost/slash-menu": {
    selected: [
      {
        key: INPUT,
        code: "ArrowDown",
        until: withText('[data-kesai-item][aria-selected="true"]', "Heading 2"),
      },
    ],
    hover: [{ point: withText("[data-kesai-item]", "Heading 2") }],
    filled: [{ type: INPUT, text: "head" }],
  },
  "docmost/search-spotlight": {
    selected: [
      {
        key: INPUT,
        code: "ArrowDown",
        until: withText('[data-kesai-item][aria-selected="true"]', "Distress calls"),
      },
    ],
    empty: [{ type: INPUT, text: "checkzzz" }],
  },
  "docmost/page-actions-menu": {
    hover: [{ point: withText("[data-kesai-item]", "Stop watching") }],
  },
  "docmost/space-switcher": {
    hover: [{ point: withText("[data-kesai-item]", "General") }],
  },
  "calcom/event-type-menu": {
    hover: [{ click: q("[data-kesai-trigger]") }, { hover: TARGET("hover") }],
    focus: [{ click: q("[data-kesai-trigger]") }, { focus: TARGET("focus") }],
  },
  "formbricks/survey-actions": {
    hover: [
      {
        key: q("[data-kesai-trigger]"),
        code: "Enter",
        until: q('[data-kesai-part="survey-actions"]'),
      },
      { hover: TARGET("hover") },
    ],
    focus: [
      {
        key: q("[data-kesai-trigger]"),
        code: "Enter",
        until: q('[data-kesai-part="survey-actions"]'),
      },
      { focus: TARGET("focus") },
    ],
  },
  "formbricks/survey-list": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
  },
  "formbricks/add-question": {
    hover: [{ click: q("[data-kesai-trigger]") }, { hover: TARGET("hover") }],
    focus: [{ click: q("[data-kesai-trigger]") }, { focus: TARGET("focus") }],
  },
  "formbricks/response-filter": {
    hover: [{ click: q("[data-kesai-trigger]") }, { point: TARGET("hover") }],
    focus: [{ click: q("[data-kesai-trigger]") }, { focus: TARGET("focus") }],
  },
  "calcom/bookings-tabs": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
    selected: [{ click: TARGET("selected") }],
  },
  "calcom/reject-dialog": {
    focus: [{ focus: TARGET("focus") }],
    filled: [{ type: TARGET("filled"), text: "That week is booked for the print run." }],
    hover: [{ hover: TARGET("hover") }],
  },
  "calcom/location-select": {
    hover: [{ click: q("[data-kesai-trigger]") }, { hover: TARGET("hover") }],
    focus: [{ click: q("[data-kesai-trigger]") }, { focus: TARGET("focus") }],
  },
  "calcom/event-setup-nav": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
    selected: [{ click: TARGET("selected") }],
  },
  "calcom/embed-dialog": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
  },
  "calcom/shell-sidebar": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
    open: [{ click: TARGET("open") }],
  },
  "formbricks/question-card": {
    hover: [{ hover: TARGET("hover") }],
    focus: [
      {
        key: withText('[data-kesai-part="question-card"] [role="tab"]', "Content"),
        code: "ArrowRight",
        until: () =>
          document.activeElement?.textContent === "Settings" ? TARGET("focus")() : null,
      },
    ],
    selected: [{ click: TARGET("selected") }],
  },
  "formbricks/share-modal": {
    hover: [{ hover: TARGET("hover") }],
    focus: [{ focus: TARGET("focus") }],
  },
  "calcom/new-event-type": {
    focus: [{ focus: TARGET("focus") }],
    filled: [{ type: TARGET("filled"), text: "Portfolio review" }],
    hover: [{ hover: TARGET("hover") }],
  },
};

let hoverRulesAdded = false;
/** Copy every `:hover` rule as a `[data-kesai-hover]` rule, inside the same @media/@layer. */
function emulateHover() {
  if (hoverRulesAdded) return;
  hoverRulesAdded = true;
  const visit = (rules: CSSRuleList, parent: CSSStyleSheet | CSSGroupingRule | CSSStyleRule) => {
    for (const rule of [...rules]) {
      if (rule instanceof CSSStyleRule && rule.selectorText.includes(":hover")) {
        const copy = rule.cssText.replace(
          rule.selectorText,
          rule.selectorText.replaceAll(":hover", "[data-kesai-hover]"),
        );
        try {
          parent.insertRule(copy, parent.cssRules.length);
        } catch {
          // A rule the browser won't re-parse in this position: skip it.
        }
      }
      if ("cssRules" in rule && (rule as CSSGroupingRule).cssRules?.length) {
        visit((rule as CSSGroupingRule).cssRules, rule as CSSGroupingRule);
      }
    }
  };
  for (const sheet of [...document.styleSheets]) {
    try {
      visit(sheet.cssRules, sheet);
    } catch {
      // Cross-origin sheet: unreadable, and not the kit's.
    }
  }
}

const setValue = (el: HTMLInputElement | HTMLTextAreaElement, text: string) => {
  const proto =
    el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  setter?.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Wait for each step's target (the part may still be opening), then run it. */
async function run(step: Step) {
  const find =
    "focus" in step
      ? step.focus
      : "hover" in step
        ? step.hover
        : "point" in step
          ? step.point
          : "click" in step
            ? step.click
            : "key" in step
              ? step.key
              : "draw" in step
                ? step.draw
                : "hold" in step
                  ? step.hold
                  : step.type;
  let el = find();
  for (let i = 0; !el && i < 40; i++) {
    await wait(50);
    el = find();
  }
  if ("hold" in step) {
    document.documentElement.setAttribute("data-kesai-hold", "");
    return true;
  }
  if (!(el instanceof HTMLElement)) return false;
  if ("focus" in step) {
    el.focus();
    if (step.select && el instanceof HTMLInputElement) el.select();
  } else if ("hover" in step) {
    emulateHover();
    // A hovered element's ancestors match :hover too.
    for (let n: Element | null = el; n; n = n.parentElement) n.setAttribute("data-kesai-hover", "");
  } else if ("point" in step) {
    if (step.delay) await wait(step.delay);
    const r = el.getBoundingClientRect();
    const [dx, dy] = step.at ?? [r.width / 2, r.height / 2];
    const at = { bubbles: true, clientX: r.x + dx, clientY: r.y + dy };
    for (const type of ["pointerover", "pointerenter", "pointermove"])
      el.dispatchEvent(new PointerEvent(type, { ...at, pointerType: "mouse" }));
    for (const type of ["mouseover", "mouseenter", "mousemove"])
      el.dispatchEvent(new MouseEvent(type, at));
  } else if ("click" in step) {
    if (!step.until?.()) el.click();
  } else if ("key" in step) {
    el.focus();
    for (let i = 0; i < 20 && !step.until(); i++) {
      el.dispatchEvent(
        new KeyboardEvent("keydown", { key: step.code, bubbles: true, cancelable: true }),
      );
      await wait(30);
    }
  } else if ("draw" in step) {
    const r = el.getBoundingClientRect();
    const pts = step.path.flatMap(([x0, y0], i) => {
      // Fill in between the given points so the pad sees a dense stroke, as a real pointer gives.
      const [x1, y1] = step.path[i + 1] ?? [x0, y0];
      const n = i + 1 < step.path.length ? 3 : 1;
      return Array.from({ length: n }, (_, k) => [
        x0 + ((x1 - x0) * k) / n,
        y0 + ((y1 - y0) * k) / n,
      ]);
    });
    const fire = (type: string, [x, y]: number[]) =>
      el.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: "mouse",
          isPrimary: true,
          button: type === "pointermove" ? -1 : 0,
          buttons: type === "pointerup" ? 0 : 1,
          clientX: r.left + x * r.width,
          clientY: r.top + y * r.height,
        }),
      );
    fire("pointerdown", pts[0]);
    for (const p of pts.slice(1)) fire("pointermove", p);
    fire("pointerup", pts[pts.length - 1]);
  } else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.focus();
    setValue(el, step.text);
  }
  await wait(60);
  return true;
}

/** Run `state` for `part`; resolves to false when the part has no such state. */
const OPENS_FRAMED: Record<string, Step> = {
  "calcom/date-override": { click: q("[data-kesai-trigger]") },
  "calcom/embed-dialog": { click: q("[data-kesai-trigger]") },
  "calcom/event-type-menu": { click: q("[data-kesai-trigger]") },
  "calcom/location-select": { click: q("[data-kesai-trigger]") },
  "calcom/new-event-type": { click: q("[data-kesai-trigger]") },
  "calcom/reject-dialog": { click: q("[data-kesai-trigger]") },
  "formbricks/add-question": { click: q("[data-kesai-trigger]") },
  "formbricks/response-filter": { click: q("[data-kesai-trigger]") },
  "formbricks/share-modal": { click: q("[data-kesai-trigger]") },
  "formbricks/survey-actions": {
    key: q("[data-kesai-trigger]"),
    code: "Enter",
    until: () => document.querySelector('[data-kesai-part="survey-actions"]'),
  },
};

let openedFramed = false;

export async function applyState(part: string, state: string | null): Promise<boolean> {
  // A framed demo whose part is a menu or dialog opens it, so the page shows the part, not a button.
  const framedOpen = new URLSearchParams(location.search).has("embed") && part in OPENS_FRAMED;
  if (!state || state === "default") {
    // Once only: the effect can run twice, and a second press would close it again.
    if (framedOpen && !openedFramed) {
      openedFramed = true;
      await wait(300);
      await run(OPENS_FRAMED[part] as Step);
    }
    return true;
  }
  const steps = STATES[part.split("/").slice(0, 2).join("/")]?.[state];
  if (!steps) return false;
  await wait(300); // let open animations settle, as the capture did
  for (const step of steps) if (!(await run(step))) return false;
  document.documentElement.setAttribute("data-kesai-state", state);
  return true;
}
