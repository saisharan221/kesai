/**
 * From a part's recorded `a11y.keyboard` checks to the suite's stable check ids.
 *
 * A check recorded with an `id` (the contract's optional field) uses it as-is. An older record
 * that only has the sentence is matched by what it describes. A sentence that matches nothing is
 * kept with a slug id; the suite then reports it as having no automated check. It is never
 * silently dropped.
 */
import { CHECKS } from "./suite.ts";
// Loaded for what it adds to CHECKS: a toolbar's checks.
import "./board.ts";
import "./booker.ts";
import "./colourpicker.ts";
import "./commandbar.ts";
import "./datepicker.ts";
import "./disclosure.ts";
import "./nav.ts";
import "./presets.ts";
import "./combobox.ts";
import "./table.ts";
import "./tabs.ts";
import "./metricsbar.ts";
import "./filterbar.ts";
import "./worldmap.ts";
import "./settingsform.ts";
import "./chartpanel.ts";
import "./datefilter.ts";
import "./fields.ts";
import "./drawer.ts";
import "./docmost.ts";
import "./documenso.ts";
import "./schedule.ts";
import "./sidebar.ts";
import "./toolbar.ts";

export interface RecordedCheck {
  id?: string;
  check: string;
  pass: boolean;
  note?: string;
}

export interface SuiteCheck {
  id: string;
  /** The sentence from the part data, shown in results. */
  check: string;
  /** Whether the suite can run it. */
  automated: boolean;
  /** What the original did when it was captured. */
  original: { pass: boolean; note?: string };
}

/** Stable ids, most specific first: the escape/focus one must win over plain "escape closes". */
const MATCHERS: [id: string, re: RegExp][] = [
  [
    "escape-restores-focus",
    /escape\b.*\b(returns?|restores?|back)\b.*focus|focus.*\bafter escape/i,
  ],
  ["escape-closes", /escape\b.*\bclose/i],
  [
    "open-focuses-input",
    /(⌘|ctrl|cmd|meta).*(opens?).*focus|open(s|ing)?\b.*\bfocus.*(search|input|field)/i,
  ],
  ["open-focuses-first", /open(s|ing)?\b.*\bfocus.*\bfirst (control|link|button)/i],
  [
    "open-moves-focus",
    /open(s|ing)?\b.*\bfocus.*\b(inside|into|in the) (the )?(dialog|panel|part|menu)/i,
  ],
  ["open-with-shortcut", /^\S{1,14} (on the [a-z]+ )?opens? the (dialog|menu|panel|part)$/i],
  // A toolbar's checks. "Every tool has an accessible name" must not read as the dialog's name.
  ["number-key-selects", /^\S{1,5} (on the [a-z]+ )?makes\b.*\bactive (tool|item|option)/i],
  ["tab-reaches-active-tool", /\btab\b.*\breach(es)?\b.*\bactive (tool|item|option)/i],
  ["one-tab-stop", /\b(one|a single) tab stop\b/i],
  ["arrow-moves", /arrow\s*(right|left)\b.*\bmoves?\b/i],
  ["group-named", /\bnamed (group|toolbar|radio ?group)\b/i],
  ["tools-named", /\b(every|each) (tool|item|option)\b.*\baccessible name/i],
  ["shortcuts-exposed", /shortcuts?\b.*\bexposed|aria-keyshortcuts/i],
  ["dialog-named", /accessible name/i],
  ["shift-tab-wraps", /shift\+tab\b.*\bfirst\b.*\bwraps?/i],
  ["focus-trapped", /focus.*\btrapp|\btab\b.*\b(keep|stays|never leaves|doesn.t leave)/i],
  ["page-down-scrolls", /page ?down\b.*\bscroll/i],
  ["arrow-down-moves", /arrow\s*down\b.*\bmoves?/i],
  ["arrow-up-moves", /arrow\s*up\b.*\bmoves?/i],
  ["highlight-announced", /(highlight|active).*\b(exposed|announced)|screen reader/i],
  ["enter-runs", /\benter\b.*\bruns?\b/i],
  ["tab-reaches-all", /\btab\b.*\breach/i],
  ["focus-visible", /visible focus|focus (indicator|ring)/i],
];

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);

export function checkId(c: RecordedCheck): string {
  if (c.id) return c.id;
  return MATCHERS.find(([, re]) => re.test(c.check))?.[0] ?? slug(c.check);
}

export function suiteFor(recorded: RecordedCheck[]): SuiteCheck[] {
  const out: SuiteCheck[] = [];
  for (const c of recorded) {
    const id = checkId(c);
    if (out.some((o) => o.id === id)) throw new Error(`Two recorded checks map to "${id}"`);
    out.push({
      id,
      check: c.check,
      automated: id in CHECKS,
      original: { pass: c.pass, ...(c.note ? { note: c.note } : {}) },
    });
  }
  return out;
}
