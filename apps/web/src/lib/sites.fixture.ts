// Test-only fixture for the Sites v2 UI: a fictional Twenty teardown and a trimmed copy of the
// live Grafana v1 record, used by the unit tests (shape, REAL_BRANDS). The dev server no longer
// serves it: /sites in dev reads Session A's real bundle (see sites.local.ts). FICTIONAL DATA: the
// source paths, commit, keyboard and axe results and every state image (drawn as SVG below) are
// made up; the matched previews are real Kesai entries.
import type { CompareEntry } from "@cc/core";
import { copyVerdict, type PartState, REVIEW_CHECKLIST_KEYS } from "@cc/core/sites";
import type {
  GalleryPart,
  MatchEntry,
  PartView,
  SeenInPart,
  SitePage,
  SiteSummary,
  SitesGallery,
} from "./sites.server.ts";
import type { StateImage, StateView, TeardownPart, TeardownSite } from "./teardown.ts";

const P = "https://previews.kesai.dev";
const SCALE = 1.5;

// ---------------------------------------------------------------------------------------------
// Drawing: a small Twenty-like look (Inter-ish, 4px radius, grey borders, blue accent).

interface Theme {
  bg: string;
  panel: string;
  hover: string;
  line: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  danger: string;
  shadow: string;
}

const LIGHT: Theme = {
  bg: "#ffffff",
  panel: "#ffffff",
  hover: "#f1f1f1",
  line: "#ebebeb",
  text: "#333333",
  muted: "#999999",
  accent: "#1961ed",
  accentSoft: "#e8efff",
  danger: "#e5484d",
  shadow: "rgba(0,0,0,0.08)",
};
const DARK: Theme = {
  bg: "#171717",
  panel: "#1d1d1d",
  hover: "#292929",
  line: "#333333",
  text: "#ebebeb",
  muted: "#818181",
  accent: "#4a7dff",
  accentSoft: "#1d2a4a",
  danger: "#ff6369",
  shadow: "rgba(0,0,0,0.5)",
};
const FONT = "Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (
  x: number,
  y: number,
  s: string,
  fill: string,
  size = 13,
  weight = 400,
  anchor = "start",
) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" font-family="${FONT}">${esc(s)}</text>`;
const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 4,
  stroke = "",
  sw = 1,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ""}/>`;

function svg(w: number, h: number, body: string, t: Theme): string {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * SCALE}" height="${h * SCALE}" viewBox="0 0 ${w} ${h}">${rect(0, 0, w, h, t.bg, 0)}${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
}

function variant(
  v: StateImage["variant"],
  w: number,
  h: number,
  draw: (t: Theme, w: number) => string,
): StateImage {
  const t = v === "dark" ? DARK : LIGHT;
  return { variant: v, image: svg(w, h, draw(t, w), t), width: w * SCALE, height: h * SCALE };
}

function states(
  list: {
    state: PartState;
    h: number;
    phoneH?: number;
    note?: string;
    draw: (t: Theme, w: number, state: string) => string;
  }[],
  width: number,
  phoneWidth: number,
): StateView[] {
  return list.map((s) => ({
    state: s.state,
    captured: ["light", "dark", "phone"],
    ...(s.note ? { note: s.note } : {}),
    variants: [
      variant("light", width, s.h, (t, w) => s.draw(t, w, s.state)),
      variant("dark", width, s.h, (t, w) => s.draw(t, w, s.state)),
      variant("phone", phoneWidth, s.phoneH ?? s.h, (t, w) => s.draw(t, w, s.state)),
    ],
  }));
}

// Date field + calendar popover (InternalDatePicker).
function dateField(t: Theme, w: number, state: string): string {
  const focus = state === "focus" || state === "open";
  const error = state === "error";
  const fill = state === "hover" ? t.hover : t.panel;
  const stroke = error ? t.danger : focus ? t.accent : state === "hover" ? t.muted : t.line;
  const value = error ? "14/13/2026" : "Mar 14, 2026";
  let out = "";
  if (state === "focus") out += rect(5, 5, w - 10, 38, "none", 6, t.accentSoft, 3);
  out += rect(8, 8, w - 16, 32, fill, 4, stroke, focus || error ? 1.5 : 1);
  out += `<path d="M20 18h10v10H20zM20 21h10M23 16v4M27 16v4" stroke="${t.muted}" fill="none" stroke-width="1.2"/>`;
  out += text(40, 29, value, error ? t.danger : t.text, 13);
  if (error) out += text(10, 58, "Enter a date as mm/dd/yyyy", t.danger, 12);
  return out;
}

function dateOpen(t: Theme, w: number, state: string): string {
  let out = dateField(t, w, "open");
  const y0 = 48;
  out += `<rect x="9" y="${y0 + 1}" width="${w - 18}" height="300" rx="6" fill="${t.shadow}"/>`;
  out += rect(8, y0, w - 16, 298, t.panel, 6, t.line);
  out += text(22, y0 + 26, "March 2026", t.text, 13, 600);
  out += `<path d="M${w - 52} ${y0 + 17}l-5 5 5 5M${w - 28} ${y0 + 17}l5 5-5 5" stroke="${t.muted}" fill="none" stroke-width="1.4"/>`;
  const cell = (w - 40) / 7;
  ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].forEach((d, i) => {
    out += text(20 + cell * i + cell / 2, y0 + 54, d, t.muted, 11, 500, "middle");
  });
  for (let i = 0; i < 35; i++) {
    const day = i - 6 + 1;
    const x = 20 + cell * (i % 7);
    const y = y0 + 64 + Math.floor(i / 7) * 34;
    const n = day < 1 ? 28 + day : day > 31 ? day - 31 : day;
    const outside = day < 1 || day > 31;
    if (day === 14 && state !== "empty") out += rect(x + 2, y + 2, cell - 4, 28, t.accent, 4);
    if (day === 6) out += rect(x + 2, y + 2, cell - 4, 28, "none", 4, t.line);
    out += text(
      x + cell / 2,
      y + 21,
      String(n),
      day === 14 && state !== "empty" ? "#ffffff" : outside ? t.muted : t.text,
      12,
      day === 14 ? 600 : 400,
      "middle",
    );
  }
  out += `<line x1="8" x2="${w - 8}" y1="${y0 + 244 + 12}" y2="${y0 + 244 + 12}" stroke="${t.line}"/>`;
  out += text(22, y0 + 284, "Clear", t.muted, 12, 500);
  return out;
}

// Relation picker (single record select with search).
// Invented companies with plain colour squares: never real brands or logos in fixtures.
const COMPANIES = [
  ["Northwind", "#e5484d"],
  ["Bluefin Labs", "#3b82f6"],
  ["Lumen & Co", "#8b5cf6"],
  ["Orchard", "#10b981"],
  ["Kestrel", "#f59e0b"],
  ["Tidewell", "#64748b"],
] as const;

function relation(t: Theme, w: number, state: string): string {
  const typed = state === "filled" ? "lu" : state === "empty" ? "Zz" : "";
  let out = rect(1, 1, w - 2, 278, t.panel, 6, t.line);
  out += rect(
    8,
    8,
    w - 16,
    30,
    state === "focus" || typed ? t.panel : t.hover,
    4,
    state === "focus" || typed ? t.accent : "none",
  );
  out += text(18, 28, typed || "Search", typed ? t.text : t.muted, 13);
  out += `<line x1="1" x2="${w - 1}" y1="46" y2="46" stroke="${t.line}"/>`;
  const rows =
    state === "empty"
      ? []
      : state === "filled"
        ? COMPANIES.filter(([n]) => n.toLowerCase().includes("lu"))
        : COMPANIES;
  if (!rows.length) {
    out += text(18, 76, "No results", t.muted, 13);
    out += `<line x1="1" x2="${w - 1}" y1="236" y2="236" stroke="${t.line}"/>`;
    out += text(18, 262, "+ Add new", t.text, 13, 500);
    return out;
  }
  rows.forEach(([name, color], i) => {
    const y = 54 + i * 32;
    if (i === (state === "hover" ? 2 : -1) || (state === "filled" && i === 0))
      out += rect(6, y, w - 12, 30, t.hover, 4);
    out += rect(16, y + 8, 14, 14, color, 3);
    out += text(38, y + 20, name, t.text, 13);
    if (name === "Lumen & Co" && state !== "filled")
      out += `<path d="M${w - 26} ${y + 15}l3 3 6-6" stroke="${t.accent}" fill="none" stroke-width="1.6"/>`;
  });
  return out;
}

// Opportunity board (RecordBoard).
const COLUMNS = [
  [
    "New",
    "#d7ecff",
    "#1b3a5c",
    [
      ["Northwind", "$12,000"],
      ["Orchard", "$4,500"],
    ],
  ],
  ["Meeting", "#ffe8c7", "#4a3511", [["Lumen & Co", "$30,000"]]],
  [
    "Proposal",
    "#e6dcff",
    "#33254f",
    [
      ["Kestrel", "$85,000"],
      ["Tidewell", "$18,200"],
    ],
  ],
  ["Customer", "#d5f5e0", "#173d26", []],
] as const;

function board(t: Theme, w: number, state: string): string {
  const cols = w < 500 ? 2 : 4;
  const colW = (w - 16 - (cols - 1) * 8) / cols;
  let out = "";
  COLUMNS.slice(0, cols).forEach(([name, light, dark, cards], c) => {
    const x = 8 + c * (colW + 8);
    out += rect(x, 10, 10 + name.length * 7.4, 20, t === DARK ? dark : light, 4);
    out += text(x + 5, 24, name, t.text, 12, 500);
    out += text(
      x + colW - 8,
      24,
      String(state === "empty" ? 0 : cards.length),
      t.muted,
      12,
      400,
      "end",
    );
    const list = state === "empty" ? [] : cards;
    list.forEach(([co, amount], i) => {
      const y = 40 + i * 92;
      const lifted = state === "hover" && c === 0 && i === 0;
      const moving = state === "selected" && c === 2 && i === 0;
      const tx = moving
        ? `transform="rotate(-3 ${x + colW / 2} ${y + 40}) translate(${colW * 0.35} 14)"`
        : "";
      out += `<g ${tx}>`;
      if (lifted || moving)
        out += `<rect x="${x + 1}" y="${y + 3}" width="${colW}" height="82" rx="6" fill="${t.shadow}"/>`;
      out += rect(x, y, colW, 82, t.panel, 6, lifted ? t.muted : t.line);
      const color = COMPANIES.find(([n]) => n === co)?.[1] ?? t.muted;
      out += rect(x + 10, y + 10, 14, 14, color, 3);
      out += text(x + 32, y + 22, co, t.text, 13, 500);
      out += text(x + 10, y + 46, "Amount", t.muted, 12);
      out += text(x + colW - 10, y + 46, amount, t.text, 12, 400, "end");
      out += text(x + 10, y + 68, "Close date", t.muted, 12);
      out += text(x + colW - 10, y + 68, "Mar 14, 2026", t.text, 12, 400, "end");
      out += "</g>";
    });
    if (state === "selected" && c === 2) out += rect(x, 40, colW, 82, "none", 6, t.accent, 1.5);
    if (!list.length) out += text(x + colW / 2, 70, "+ New", t.muted, 12, 400, "middle");
  });
  return out;
}

/** The whole screen: sidebar, view bar, the board, with the date picker and relation menu open. */
function screen(t: Theme): string {
  const W = 1440;
  let out = rect(0, 0, 220, 900, t === DARK ? "#141414" : "#fcfcfc", 0);
  out += `<line x1="220" x2="220" y1="0" y2="900" stroke="${t.line}"/>`;
  out += rect(16, 16, 20, 20, t.text, 5) + text(46, 31, "Acme", t.text, 13, 600);
  [
    "Search",
    "Settings",
    "",
    "People",
    "Companies",
    "Opportunities",
    "Tasks",
    "Notes",
    "Workflows",
  ].forEach((n, i) => {
    if (!n) return;
    const y = 60 + i * 30;
    if (n === "Opportunities") out += rect(8, y - 6, 204, 28, t.hover, 4);
    out += rect(20, y + 1, 14, 14, "none", 3, t.muted, 1.2);
    out += text(
      44,
      y + 13,
      n,
      n === "Opportunities" ? t.text : t.muted,
      13,
      n === "Opportunities" ? 500 : 400,
    );
  });
  out += text(240, 32, "Opportunities", t.text, 13, 500);
  out += `<line x1="220" x2="${W}" y1="52" y2="52" stroke="${t.line}"/>`;
  out +=
    text(240, 78, "By stage", t.text, 13, 500) +
    text(320, 78, "Filter", t.muted, 13) +
    text(380, 78, "Sort", t.muted, 13);
  out += `<line x1="220" x2="${W}" y1="96" y2="96" stroke="${t.line}"/>`;
  out += `<g transform="translate(232 104)">${board(t, 1180, "default")}</g>`;
  // Date picker opened from the first card's close date.
  out += `<g transform="translate(420 190)">${dateOpen(t, 280, "open")}</g>`;
  // Relation menu opened from a Proposal card's company.
  out += `<g transform="translate(1010 170)">${relation(t, 240, "default")}</g>`;
  return out;
}

const SCREEN_W = 1440;
const SCREEN_H = 900;
const screenImg = (t: Theme) => svg(SCREEN_W, SCREEN_H, screen(t), t);

// ---------------------------------------------------------------------------------------------
// Data

const REPO = "https://github.com/twentyhq/twenty";
const COMMIT = "8c1f2e9b4a7d3c6e5f0a1b2c3d4e5f6a7b8c9d0e";
const blob = (path: string, line: number) => `${REPO}/blob/${COMMIT}/${path}#L${line}`;

const GATE = { pass: true, failures: [], checkedAt: "2026-12-05T16:30:00.000Z" };

const TWENTY: TeardownSite = {
  captureMethod: "self-hosted",
  licence: "AGPL-3.0-only",
  version: { tag: "v1.4.0", commit: COMMIT },
  repo: REPO,
  copy: copyVerdict("AGPL-3.0-only"),
  seed: {
    description:
      "Twenty's dev seed with every company, person and logo replaced by invented ones and plain colour squares.",
    fictional: true,
  },
  gate: GATE,
};

function entry(
  e: Partial<MatchEntry> & Pick<CompareEntry, "lib" | "item" | "title" | "library">,
  open: boolean,
): MatchEntry {
  const id = `${e.lib}/${e.item}`;
  const thumb = (mode: string) =>
    `${P}/${e.lib}/thumbs/${e.item}${open ? "-open" : ""}-${mode}.webp`;
  const card = (mode: string) =>
    `${P}/${e.lib}/thumbs/${e.item}${open ? "-open" : ""}-card-${mode}.webp`;
  return {
    id,
    libraryUrl: `/libraries/${e.lib}`,
    componentUrl: `/c/${id}`,
    homepage: null,
    author: null,
    licence: "MIT",
    adapter: "registry",
    adapterLabel: "shadcn registry",
    facts: { primitives: [], engines: [], packages: [], versions: {}, filesAdded: 0 },
    sizeKB: null,
    install: `npx shadcn@latest add @${e.lib}/${e.item}`,
    path: `${P}/${e.lib}/p/${e.item}.html`,
    sourceFile: `${P}/${e.lib}/src/${e.item}.json`,
    thumbs: {
      light: thumb("light"),
      dark: thumb("dark"),
      phone: `${P}/${e.lib}/thumbs/${e.item}-phone.webp`,
    },
    height: { desktop: 480, phone: 200 },
    featured: true,
    autoOpen: open,
    tone: { dark: "#0a0a0a", light: "#ffffff" },
    logo: `${P}/logos/128/${e.lib}.png`,
    card: { light: card("light"), dark: card("dark") },
    ...e,
  } as MatchEntry;
}

const COSS = entry(
  {
    lib: "coss",
    item: "p-date-picker-1",
    title: "Date picker",
    library: "Origin UI / coss",
    facts: {
      primitives: ["Base UI"],
      engines: ["date-fns"],
      packages: [],
      versions: {},
      filesAdded: 6,
    },
    sizeKB: 2,
  },
  true,
);
const INTENT = entry(
  {
    lib: "intentui",
    item: "date-picker-example",
    title: "Date Picker",
    library: "Intent UI",
    facts: { primitives: ["React Aria"], engines: [], packages: [], versions: {}, filesAdded: 15 },
    sizeKB: 1,
  },
  false,
);
const BALLMAC = entry(
  {
    lib: "ballmac",
    item: "date-picker-demo",
    title: "Date Picker: Delivery date with presets",
    library: "Ballmac UI",
    sizeKB: 3,
  },
  true,
);
const DICE = entry(
  { lib: "diceui", item: "combobox-demo", title: "Combobox", library: "Dice UI", sizeKB: 8 },
  true,
);
const HEXTA = entry(
  { lib: "hextaui", item: "combobox-demo", title: "Combobox", library: "HextaUI", sizeKB: 17 },
  true,
);

const REVIEW = {
  by: "Kesai",
  at: "2026-12-05T16:20:00.000Z",
  checklist: Object.fromEntries(REVIEW_CHECKLIST_KEYS.map((k) => [k, true])),
};
const CHECKED = "2026-12-05T15:58:00.000Z";

interface FixturePart {
  view: Omit<PartView, "crop" | "teardown"> & { teardown: TeardownPart };
  size: { w: number; h: number };
}

const DATE_PATH =
  "packages/twenty-front/src/modules/ui/input/components/internal/date/components/InternalDatePicker.tsx";
const BOARD_PATH =
  "packages/twenty-front/src/modules/object-record/record-board/components/RecordBoard.tsx";
const RELATION_PATH =
  "packages/twenty-front/src/modules/object-record/relation-picker/components/SingleRecordSelectMenuItemsWithSearch.tsx";

const box = (x: number, y: number, w: number, h: number) => ({
  x: x / SCREEN_W,
  y: y / SCREEN_H,
  w: w / SCREEN_W,
  h: h / SCREEN_H,
});

const PARTS: FixturePart[] = [
  {
    size: { w: 280, h: 356 },
    view: {
      key: "opportunities/close-date-picker",
      screen: "opportunities",
      slug: "close-date-picker",
      label: "Close date picker",
      type: "date-picker",
      typeLabel: "Date picker",
      box: box(420, 190, 280, 356),
      boxPhone: null,
      builtWith: {
        name: "twenty-front InternalDatePicker",
        tag: "confirmed",
        url: blob(DATE_PATH, 287),
        note: null,
      },
      notes:
        "A typed date field that opens a month grid under it. Monday-first weeks, today outlined, the chosen day filled in the accent, and Clear in the footer. 32px field, 4px radius.",
      summary: null,
      legacy: false,
      matches: [COSS, INTENT, BALLMAC],
      teardown: {
        kit: null,
        verification: null,
        kitRenders: [],
        source: {
          path: DATE_PATH,
          line: 287,
          component: "InternalDatePicker",
          url: blob(DATE_PATH, 287),
        },
        states: states(
          [
            {
              state: "default",
              h: 48,
              draw: dateField,
              note: "Grey 1px border, date in body text",
            },
            { state: "hover", h: 48, draw: dateField, note: "Border darkens, fill turns grey" },
            {
              state: "focus",
              h: 48,
              draw: dateField,
              note: "Accent border with a soft 3px ring",
            },
            { state: "open", h: 356, draw: dateOpen, note: "Month grid opens under the field" },
            {
              state: "empty",
              h: 356,
              draw: dateOpen,
              note: "No day filled; today keeps its outline",
            },
            {
              state: "error",
              h: 68,
              draw: dateField,
              note: "Red border and a format hint below",
            },
          ],
          280,
          358,
        ),
        a11y: {
          role: "dialog",
          keyboard: [
            { check: "Tab reaches the field", pass: true },
            { check: "Enter opens the calendar", pass: true },
            { check: "Arrow keys move the day", pass: true },
            {
              check: "Escape closes and returns focus",
              pass: false,
              note: "Focus lands on the page body, not the field.",
            },
            {
              check: "Typed date is announced",
              pass: false,
              note: "No live region; screen readers stay silent.",
            },
          ],
          axe: {
            violations: 2,
            rules: [
              {
                id: "button-name",
                impact: "critical",
                nodes: 2,
                help: "Buttons must have discernible text",
              },
              {
                id: "aria-dialog-name",
                impact: "serious",
                nodes: 1,
                help: "ARIA dialog and alertdialog nodes should have an accessible name",
              },
            ],
            checkedAt: CHECKED,
          },
        },
        grades: [
          {
            id: COSS.id,
            grade: "close",
            diff: {
              same: [
                "Popover anchored to a text field",
                "Monday-first month grid",
                "Selected day filled, today outlined",
              ],
              missing: ["Typing a date into the field", "Clear button in the footer"],
              differs: ["Month changes with a dropdown, not arrows", "8px radius instead of 4px"],
            },
          },
          {
            id: INTENT.id,
            grade: "adapt",
            diff: {
              same: ["Typed date segments", "Full keyboard support"],
              missing: ["Clear button", "Grid open by default on focus"],
              differs: ["Segmented field instead of free text", "Sunday-first weeks"],
            },
          },
          {
            id: BALLMAC.id,
            grade: "adapt",
            diff: {
              same: ["Popover month grid"],
              missing: ["Typing a date", "Error state for invalid input"],
              differs: ["Preset list beside the grid", "Button trigger instead of a field"],
            },
          },
        ],
        noMatch: null,
        review: REVIEW,
        gate: GATE,
        deep: null,
      },
    },
  },
  {
    size: { w: 240, h: 280 },
    view: {
      key: "opportunities/company-picker",
      screen: "opportunities",
      slug: "company-picker",
      label: "Company picker",
      type: "combobox",
      typeLabel: "Combobox",
      box: box(1010, 170, 240, 280),
      boxPhone: null,
      builtWith: {
        name: "twenty-front SingleRecordSelect",
        tag: "confirmed",
        url: blob(RELATION_PATH, 41),
        note: null,
      },
      notes:
        "Picks one company for a record. Search sits in the menu, each result has a colour square, the current one is ticked, and an empty search offers Add new.",
      summary: null,
      legacy: false,
      matches: [DICE, HEXTA],
      teardown: {
        kit: null,
        verification: null,
        kitRenders: [],
        source: {
          path: RELATION_PATH,
          line: 41,
          component: "SingleRecordSelectMenuItemsWithSearch",
          url: blob(RELATION_PATH, 41),
        },
        states: states(
          [
            {
              state: "default",
              h: 280,
              draw: relation,
              note: "Search on top, current company ticked",
            },
            { state: "hover", h: 280, draw: relation, note: "Row under the pointer turns grey" },
            { state: "focus", h: 280, draw: relation, note: "Search box gets the accent border" },
            {
              state: "filled",
              h: 280,
              draw: relation,
              note: "Typing narrows the list; first row ready",
            },
            {
              state: "empty",
              h: 280,
              draw: relation,
              note: "No results, Add new in the footer",
            },
          ],
          240,
          358,
        ),
        a11y: {
          role: "listbox",
          keyboard: [
            { check: "Arrow keys move the highlight", pass: true },
            { check: "Enter picks the highlighted company", pass: true },
            { check: "Escape closes and returns focus", pass: true },
            {
              check: "Home and End jump to the ends",
              pass: false,
              note: "Ignored; focus stays put.",
            },
          ],
          axe: { violations: 0, rules: [], checkedAt: CHECKED },
        },
        grades: [
          {
            id: DICE.id,
            grade: "close",
            diff: {
              same: [
                "Search inside the menu",
                "Ticked current value",
                "Arrow keys and Enter",
                "Empty state with an action",
              ],
              missing: [],
              differs: ["Each row needs a slot for its colour square"],
            },
          },
          {
            id: HEXTA.id,
            grade: "close",
            diff: {
              same: ["Search inside the menu", "Ticked current value"],
              missing: ["Add new on empty results"],
              differs: ["Trigger is a button, not the field itself"],
            },
          },
        ],
        noMatch: null,
        review: REVIEW,
        gate: GATE,
        deep: null,
      },
    },
  },
  {
    size: { w: 640, h: 236 },
    view: {
      key: "opportunities/stage-board",
      screen: "opportunities",
      slug: "stage-board",
      label: "Stage board",
      type: "kanban",
      typeLabel: "Kanban",
      box: box(232, 104, 1180, 250),
      boxPhone: null,
      builtWith: {
        name: "twenty-front RecordBoard",
        tag: "confirmed",
        url: blob(BOARD_PATH, 64),
        note: null,
      },
      notes:
        "Opportunities grouped by stage. Each column is a value of the record's Stage field with its own tint and count; cards show the record's key fields and drag between columns.",
      summary: null,
      legacy: false,
      matches: [],
      teardown: {
        kit: null,
        verification: null,
        kitRenders: [],
        source: { path: BOARD_PATH, line: 64, component: "RecordBoard", url: blob(BOARD_PATH, 64) },
        states: states(
          [
            {
              state: "default",
              h: 236,
              phoneH: 236,
              draw: board,
              note: "Coloured stage chips with card counts",
            },
            {
              state: "hover",
              h: 236,
              phoneH: 236,
              draw: board,
              note: "Card border darkens and it lifts",
            },
            {
              state: "selected",
              h: 236,
              phoneH: 236,
              draw: board,
              note: "Dragged card tilts; drop slot outlined",
            },
            {
              state: "empty",
              h: 236,
              phoneH: 236,
              draw: board,
              note: "Columns keep their header, offer + New",
            },
          ],
          640,
          358,
        ),
        a11y: {
          role: "grid",
          keyboard: [
            { check: "Tab reaches each card", pass: true },
            {
              check: "Cards move between columns by keyboard",
              pass: false,
              note: "Drag only; no keyboard move.",
            },
          ],
          axe: {
            violations: 1,
            rules: [
              {
                id: "aria-required-children",
                impact: "critical",
                nodes: 1,
                help: "Certain ARIA roles must contain particular children",
              },
            ],
            checkedAt: CHECKED,
          },
        },
        grades: [],
        noMatch: {
          reason:
            "No installable kanban in the catalogue groups cards by a record field, shows per-column counts and moves cards by keyboard. The boards we have are drag-only demos with fixed columns.",
        },
        review: REVIEW,
        gate: GATE,
        deep: null,
      },
    },
  },
];

function cropOfState(p: FixturePart): PartView["crop"] {
  const first = p.view.teardown.states.find((s) => s.state === "open") ?? p.view.teardown.states[0];
  const light = first?.variants.find((v) => v.variant === "light");
  const dark = first?.variants.find((v) => v.variant === "dark");
  if (!light) return null;
  return {
    light: light.image,
    dark: dark?.image ?? null,
    width: light.width,
    height: light.height,
    tone: { light: "#ffffff", dark: "#171717" },
  };
}

const twentyParts: PartView[] = PARTS.map((p) => ({ ...p.view, crop: cropOfState(p) }));

function galleryPart(p: PartView): GalleryPart {
  const crop = p.crop;
  if (!crop) throw new Error("fixture part without crop");
  const best = p.matches[0] ?? null;
  return {
    site: "twenty",
    siteName: "Twenty",
    siteLogo: null,
    key: p.key,
    label: p.label,
    type: p.type,
    typeLabel: p.typeLabel,
    crop,
    match: best,
    builtWith: p.builtWith,
    teardown: {
      grade: best ? (p.teardown?.grades.find((g) => g.id === best.id)?.grade ?? null) : null,
      source: p.teardown?.source ?? null,
      licence: TWENTY.licence,
      copy: TWENTY.copy,
      version: TWENTY.version.tag,
      states: p.teardown?.states.length ?? 0,
      keyboard: p.teardown?.a11y?.keyboard.length
        ? {
            pass: p.teardown.a11y.keyboard.filter((k) => k.pass).length,
            total: p.teardown.a11y.keyboard.length,
          }
        : null,
      graded: p.teardown?.grades.length ?? 0,
      kit: null,
    },
    legacy: false,
  };
}

const twentyGallery = twentyParts.map(galleryPart);

const TWENTY_SUMMARY: SiteSummary = {
  slug: "twenty",
  name: "Twenty",
  url: "https://twenty.com",
  category: "crm",
  categoryLabel: "CRM",
  summary:
    "The open-source CRM. Records, boards and relations in a calm, dense UI built on its own component package.",
  ossAlternativeTo: "Salesforce",
  partCount: twentyParts.length,
  logo: null,
  hero: twentyGallery[0] ?? null,
  patterns: ["table"],
  teardown: TWENTY,
  legacy: false,
  showcase: twentyGallery,
  stateCount: twentyParts.reduce((n, p) => n + (p.teardown?.states.length ?? 0), 0),
};

// A trimmed copy of the live Grafana record (v1: no teardown), to check the fallback.
const G = `${P}/sites/grafana`;
const BALLMAC_REAL = {
  ...BALLMAC,
  card: {
    light: `${P}/ballmac/thumbs/date-picker-demo-open-card-light.webp`,
    dark: `${P}/ballmac/thumbs/date-picker-demo-open-card-dark.webp`,
  },
};
const GRAFANA_PART: PartView = {
  key: "dashboard/time-range-picker",
  screen: "dashboard",
  slug: "time-range-picker",
  label: "Time range picker",
  type: "date-picker",
  typeLabel: "Date picker",
  box: { h: 0.4889, w: 0.3847, x: 0.412, y: 0.1037 },
  boxPhone: null,
  crop: {
    light: `${G}/dashboard-time-range-picker-crop-light-1f51c24ca6.webp`,
    dark: `${G}/dashboard-time-range-picker-crop-dark-35c3dc4950.webp`,
    width: 851,
    height: 680,
    tone: { dark: "#14171d", light: "#f9f9f9" },
  },
  builtWith: {
    name: "@grafana/ui TimeRangePicker",
    tag: "confirmed",
    url: "https://github.com/grafana/grafana/blob/main/packages/grafana-ui/src/components/DateTimePickers/TimeRangePicker.tsx",
    note: "The picker opened from the dashboard toolbar.",
  },
  notes:
    "Two-column popover: absolute From and To fields with calendar buttons on the left, a searchable list of relative ranges on the right, time zone row in the footer. Compact 32px controls, 2px radius, orange accent on the selected range.",
  summary: null,
  legacy: true,
  matches: [BALLMAC_REAL],
  teardown: null,
};
const GRAFANA_LOGO = { url: `${G}/logo-c47d375953.png`, tone: null };
const GRAFANA_GALLERY: GalleryPart = {
  site: "grafana",
  siteName: "Grafana",
  siteLogo: GRAFANA_LOGO,
  key: GRAFANA_PART.key,
  label: GRAFANA_PART.label,
  type: GRAFANA_PART.type,
  typeLabel: GRAFANA_PART.typeLabel,
  crop: GRAFANA_PART.crop as NonNullable<PartView["crop"]>,
  match: BALLMAC_REAL,
  builtWith: GRAFANA_PART.builtWith,
  teardown: null,
  legacy: true,
};
const GRAFANA_SUMMARY: SiteSummary = {
  slug: "grafana",
  name: "Grafana",
  url: "https://play.grafana.org",
  category: "observability",
  categoryLabel: "Observability",
  summary: "Open-source dashboards for metrics, logs and traces.",
  ossAlternativeTo: "Datadog",
  partCount: 1,
  logo: GRAFANA_LOGO,
  hero: GRAFANA_GALLERY,
  patterns: ["dashboard"],
  teardown: null,
  legacy: true,
  showcase: [GRAFANA_GALLERY],
  stateCount: 0,
};

function twentyPage(more: SiteSummary[]): SitePage {
  return {
    site: {
      slug: "twenty",
      name: "Twenty",
      url: "https://twenty.com",
      category: "crm",
      categoryLabel: "CRM",
      summary: TWENTY_SUMMARY.summary,
      ossAlternativeTo: "Salesforce",
      builtWith: [
        {
          name: "twenty-ui",
          tag: "confirmed",
          url: `${REPO}/tree/${COMMIT}/packages/twenty-ui`,
          note: "Twenty's own component package in the monorepo.",
        },
        {
          name: "React and Emotion",
          tag: "confirmed",
          url: `${REPO}/blob/${COMMIT}/packages/twenty-front/package.json`,
          note: null,
        },
      ],
      captureMethod: "self-hosted",
      hero: "twenty/opportunities/close-date-picker",
      designMd: false,
      logo: null,
      teardown: TWENTY,
    },
    screens: [
      {
        slug: "opportunities",
        title: "Opportunities board",
        imageLight: screenImg(LIGHT),
        imageDark: screenImg(DARK),
        imagePhone: null,
        thumb: screenImg(LIGHT),
        width: SCREEN_W,
        height: SCREEN_H,
        phoneWidth: null,
        phoneHeight: null,
        capturedAt: "2026-12-05T15:40:00.000Z",
        sourceUrl: `${REPO}/tree/${COMMIT}`,
        route: "/objects/opportunities",
        patterns: ["table"],
        mode: "platform",
        density: "dense",
        why: [],
        specs: null,
      },
    ],
    parts: twentyParts,
    more,
  };
}

function grafanaPage(more: SiteSummary[]): SitePage {
  return {
    site: {
      slug: "grafana",
      name: "Grafana",
      url: "https://play.grafana.org",
      category: "observability",
      categoryLabel: "Observability",
      summary:
        "Open-source dashboards for metrics, logs and traces. Dense, keyboard-friendly UI built on its own open-source component library.",
      ossAlternativeTo: "Datadog",
      builtWith: [
        {
          tag: "confirmed",
          url: "https://github.com/grafana/grafana/blob/main/packages/grafana-ui/package.json",
          name: "@grafana/ui",
          note: null,
        },
        {
          tag: "confirmed",
          url: "https://github.com/grafana/grafana/blob/main/packages/grafana-ui/package.json",
          name: "React and Emotion",
          note: null,
        },
      ],
      captureMethod: "public",
      hero: "grafana/dashboard/time-range-picker",
      designMd: false,
      logo: GRAFANA_LOGO,
      teardown: null,
    },
    screens: [
      {
        slug: "dashboard",
        title: "Dashboard",
        imageLight: `${G}/dashboard-light-7f3f2e35bd.webp`,
        imageDark: `${G}/dashboard-dark-6fb08d129b.webp`,
        imagePhone: null,
        thumb: `${G}/dashboard-thumb-05477039d1.webp`,
        width: 1440,
        height: 900,
        phoneWidth: null,
        phoneHeight: null,
        capturedAt: "2026-12-03T13:04:13.978Z",
        sourceUrl: "https://play.grafana.org/d/000000110/business-metrics?orgId=1&theme=light",
        route: null,
        patterns: ["dashboard"],
        mode: "platform",
        density: "dense",
        why: [],
        specs: null,
      },
    ],
    parts: [GRAFANA_PART],
    more,
  };
}

// ---------------------------------------------------------------------------------------------
// Merges: live data wins; the fixture only fills what the database doesn't have.

const FIXTURE_SITES = [TWENTY_SUMMARY, GRAFANA_SUMMARY];

export function fixtureGallery(live: SitesGallery): SitesGallery {
  const have = new Set(live.sites.map((s) => s.slug));
  const add = FIXTURE_SITES.filter((s) => !have.has(s.slug));
  return {
    sites: [...add, ...live.sites],
    parts: [
      ...add.flatMap((s) => (s.slug === "twenty" ? twentyGallery : [GRAFANA_GALLERY])),
      ...live.parts,
    ],
  };
}

export function fixtureSitePage(slug: string, all: readonly SiteSummary[]): SitePage | null {
  const more = all.filter((s) => s.slug !== slug);
  if (slug === "twenty") return twentyPage(more);
  if (slug === "grafana") return grafanaPage(more);
  return null;
}

export function fixtureSeenIn(type: string, live: SeenInPart[]): SeenInPart[] {
  const have = new Set(live.map((p) => `${p.site}/${p.key}`));
  const add = [...twentyGallery, GRAFANA_GALLERY]
    .filter((p) => p.type === type && !have.has(`${p.site}/${p.key}`))
    .map((p) => ({ ...p, url: `/sites/${p.site}?part=${encodeURIComponent(p.key)}` }));
  return [...add, ...live];
}
