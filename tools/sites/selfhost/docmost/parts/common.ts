// One factory for Docmost's part specs. The keyboard checks are the verify suite's own (and
// tools/verify/src/docmost.ts), run on the original through an adapter for its DOM, so the
// original and a kit are asked the same questions.
import type { PartState, ScreenVariant } from "@cc/core/sites";
import type { Page } from "playwright";
import { type Adapter, CHECKS, KIT_ADAPTER } from "../../../../verify/src/suite.ts";
import "../../../../verify/src/toolbar.ts";
import "../../../../verify/src/table.ts";
import "../../../../verify/src/docmost.ts";
import type { CropMargin } from "../../../src/content.ts";
import type { PartSpec } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { origin } from "../session.ts";

export const pause = (page: Page, ms = 400) => page.waitForTimeout(ms);
export const SRC = (file: string) => `[data-kesai-src^="apps/client/src/${file}:"]`;

const CHECK_TEXT: Record<string, string> = {
  "open-focuses-input": "Opening puts focus in the search field",
  "open-moves-focus": "Opening moves focus into the menu",
  "arrow-down-moves": "Arrow Down moves the highlight to the next row",
  "arrow-up-moves": "Arrow Up moves the highlight back",
  "highlight-announced": "The highlighted row is exposed to assistive tech",
  "enter-runs": "Enter runs the highlighted row",
  "escape-closes": "Escape closes it",
  "escape-restores-focus": "After Escape, focus is back where it was",
  "dialog-named": "The dialog has an accessible name",
  "focus-visible": "Every Tab stop shows a focus mark",
  "tree-arrows": "Arrow Down moves focus to the next page in the tree",
  "tree-expands": "Arrow Right expands a collapsed page",
  "toolbar-role": "The buttons sit in a named toolbar",
  "toggle-state": "Format buttons expose whether they are on",
  "buttons-named": "Every icon button has an accessible name",
  "rows-are-a-table": "Rows and columns are exposed as a table",
  "reply-posts": "Ctrl or ⌘+Enter posts the reply",
  "current-page-exposed": "The current page is marked in the breadcrumbs",
};

/** The screen each part is shown on (a site holds at most 8 screens). */
const SCREEN: Record<string, string> = {
  "slash-menu": "editor",
  "formatting-toolbar": "editor",
  "page-actions-menu": "editor",
  "comment-thread": "editor",
  "page-tree": "navigation",
  "page-tree-menu": "navigation",
  breadcrumbs: "navigation",
  "space-switcher": "navigation",
  "search-spotlight": "search",
  "members-table": "members",
  "space-settings": "space",
};

export interface Config {
  part: string;
  /** Page route, or a page title to find under the Operations space. */
  route: string;
  ready: string;
  selector: string;
  pad?: number;
  margin?: CropMargin;
  open?: (page: Page, variant: ScreenVariant) => Promise<void>;
  /** The product's own DOM, in the suite's terms. */
  adapter?: Partial<Adapter>;
  states: PartSpec["states"];
  checks: string[];
  file: string;
  component: string;
  line: RegExp;
  tagged?: string;
  anatomy?: PartSpec["anatomy"];
  flow?: PartSpec["flow"]["steps"];
  notApplicable?: Partial<Record<PartState, string>>;
}

/** The path of a seeded page, by title (slugs carry random ids). */
export async function pagePath(title: string): Promise<string> {
  const login = await fetch(`${origin}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "mara@harbourline.example", password: "kesai-local-only" }),
  });
  const cookie = login.headers.getSetCookie()[0]?.split(";")[0] ?? "";
  const res = await fetch(`${origin}/api/search`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ query: title, titleOnly: true }),
  });
  type Hit = { title: string; slugId: string; space?: { slug: string } };
  type Hits = Hit[] | { items?: Hit[] };
  const json = (await res.json()) as { data?: Hits; items?: Hit[] };
  const data = json.data;
  const items = (Array.isArray(data) ? data : data?.items) ?? json.items ?? [];
  const hit = items.find((i) => i.title === title);
  if (!hit) throw new Error(`no page called ${title}`);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `/s/${hit.space?.slug ?? "ops"}/p/${slug}-${hit.slugId}`;
}

export function part(c: Config): PartSpec {
  const adapter: Adapter = {
    ...KIT_ADAPTER,
    part: c.selector,
    trigger: "[data-kesai-none]",
    input: "[data-kesai-none]",
    item: "[data-kesai-none]",
    highlighted: "[data-kesai-none]",
    ready: c.ready,
    ...c.adapter,
  };
  const open = c.open ?? (async () => {});
  return {
    site: "docmost",
    screen: SCREEN[c.part] ?? c.part,
    part: c.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route: c.route,
    ready: c.ready,
    open,
    pad: c.pad ?? 0,
    margin: c.margin,
    selector: () => c.selector,
    states: c.states,
    notApplicable: c.notApplicable,
    keyboard: c.checks.map((id) => ({
      id,
      check: CHECK_TEXT[id] ?? id,
      run: async (page: Page) => {
        const check = CHECKS[id];
        if (!check) throw new Error(`unknown check ${id}`);
        try {
          return await check(page, adapter);
        } catch (error) {
          return { pass: false, note: String(error).split("\n")[0]?.slice(0, 200) };
        }
      },
    })),
    source: {
      path: `apps/client/src/${c.file}`,
      component: c.component,
      line: c.line,
      tagged: c.tagged ?? SRC(c.file),
    },
    anatomy: c.anatomy ?? [{ element: "root", selector: c.selector }],
    flow: {
      name: "keys",
      frameSelector: c.selector,
      framePad: 16,
      steps: c.flow ?? [{ key: "Tab", note: "Into the part", run: open as never }],
    },
  };
}

/**
 * Arrow checks for a part that highlights nothing the moment it opens (a Mantine menu, a search
 * with no query yet): bring up a highlight first, then ask whether Down and Up move it. The suite's
 * own version would fail the original for starting empty, not for how its arrows behave.
 */
export function arrowsAfter(
  spec: PartSpec,
  ready: (page: Page) => Promise<void>,
  highlighted: string,
): PartSpec {
  const label = (page: Page) =>
    page.evaluate(
      (sel) => document.querySelector(sel)?.textContent?.trim().slice(0, 60) ?? "",
      highlighted,
    );
  for (const k of spec.keyboard) {
    if (k.id !== "arrow-down-moves" && k.id !== "arrow-up-moves") continue;
    k.run = async (page) => {
      await ready(page);
      const from = await label(page);
      await page.keyboard.press("ArrowDown");
      await pause(page, 200);
      const down = await label(page);
      await page.keyboard.press("ArrowUp");
      await pause(page, 200);
      const up = await label(page);
      const pass = k.id === "arrow-down-moves" ? !!down && down !== from : !!from && up === from;
      return pass ? { pass } : { pass, note: `"${from}" → Down "${down}" → Up "${up}"` };
    };
  }
  return spec;
}
