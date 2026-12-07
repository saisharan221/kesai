// ?state=<state>: put a demo in one of the states the capture recorded for its part (default,
// open, selected, hover, focus, filled), so the web page's "See it" shows the kit the way the
// original was shot. Each state is a few DOM steps run once the part has rendered.
//
// hover can't be forced from script, so every `:hover` rule in the page's stylesheets is copied
// as a `[data-kesai-hover]` rule and the target gets that attribute (no pointer events are sent,
// so JS-driven highlights stay where they are, as in the capture).

type Find = () => Element | null | undefined;
type Step =
  | { focus: Find }
  | { hover: Find }
  | { click: Find }
  /** Press `code` until `until` finds something (at most 20 times). */
  | { key: Find; code: string; until: Find }
  | { type: Find; text: string };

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

export const STATES: Record<string, Record<string, Step[]>> = {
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
  "umami/date-range": {
    hover: [{ hover: dayIn(0, /\b10th\b/) }],
    focus: [{ focus: q('[data-kesai-part] .rdp-day button[tabindex="0"]') }],
    selected: [{ click: dayIn(0, /\b10th\b/) }, { click: dayIn(0, /\b20th\b/) }],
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

const setValue = (el: HTMLInputElement, text: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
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
        : "click" in step
          ? step.click
          : "key" in step
            ? step.key
            : step.type;
  let el = find();
  for (let i = 0; !el && i < 40; i++) {
    await wait(50);
    el = find();
  }
  if (!(el instanceof HTMLElement)) return false;
  if ("focus" in step) el.focus();
  else if ("hover" in step) {
    emulateHover();
    // A hovered element's ancestors match :hover too.
    for (let n: Element | null = el; n; n = n.parentElement) n.setAttribute("data-kesai-hover", "");
  } else if ("click" in step) el.click();
  else if ("key" in step) {
    el.focus();
    for (let i = 0; i < 20 && !step.until(); i++) {
      el.dispatchEvent(
        new KeyboardEvent("keydown", { key: step.code, bubbles: true, cancelable: true }),
      );
      await wait(30);
    }
  } else if (el instanceof HTMLInputElement) {
    el.focus();
    setValue(el, step.text);
  }
  await wait(60);
  return true;
}

/** Run `state` for `part`; resolves to false when the part has no such state. */
export async function applyState(part: string, state: string | null): Promise<boolean> {
  if (!state || state === "default") return true;
  const steps = STATES[part.split("/").slice(0, 2).join("/")]?.[state];
  if (!steps) return false;
  await wait(300); // let open animations settle, as the capture did
  for (const step of steps) if (!(await run(step))) return false;
  document.documentElement.setAttribute("data-kesai-state", state);
  return true;
}
