/**
 * Every Rocket.Chat part, captured from one table.
 *
 *   cd tools/sites && bun run selfhost/rocketchat/parts/all.ts [part …]
 *
 * Needs the local instance (../up.sh). The keyboard checks are the verification CLI's own
 * (tools/verify), run on the original through an adapter of its selectors, so the original and
 * the kits answer the same questions. See src/partrun.ts for what is written.
 */
import type { Page } from "playwright";
import "../../../../verify/src/toolbar.ts";
import { type Adapter, CHECKS, KIT_ADAPTER } from "../../../../verify/src/suite.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const ROOM = "/channel/dispatch";
const MSG =
  '[role="listitem"]:has([data-kesai-src^="apps/meteor/client/components/message/content/ThreadMetrics"])';
const MORE = '[aria-label="Message actions"] button[aria-label="More"]';
const MENU = '[role="menu"]';
const COMPOSER = 'footer[aria-label="Room composer"] [role="group"]';
const PANEL = '[role="dialog"].rcx-vertical-bar, [role="dialog"][class*="vertical-bar"]';
const EMOJI = ".rcx-tile--elevation-2";
const SIDEBAR = 'nav[aria-label="Sidebar"]';

const click = async (page: Page, selector: string) => {
  await page.locator(selector).first().click();
  await page.waitForTimeout(500);
};
const CHECK_TEXT: Record<string, string> = {
  "open-focuses-input": "Opening moves focus to the search field",
  "open-focuses-first": "Opening moves focus into the part",
  "arrow-down-moves": "Arrow Down moves to the next row",
  "arrow-up-moves": "Arrow Up moves back",
  "highlight-announced": "The highlighted row is announced",
  "enter-runs": "Enter runs the highlighted row",
  "escape-closes": "Escape closes it",
  "escape-restores-focus": "After Escape, focus is back where it opened from",
  "dialog-named": "The dialog has an accessible name",
  "focus-trapped": "Tab stays inside the dialog",
  "focus-visible": "Every Tab stop shows a focus ring",
  "tab-reaches-all": "Tab visits every control",
  "tools-named": "Every action has an accessible name",
  "group-named": "The actions share one named group",
  "one-tab-stop": "The actions are one Tab stop",
};

interface Def {
  screen: string;
  part: string;
  route?: string;
  ready?: string;
  selector: string;
  /** How the part is brought up (and, on a phone, when that differs). */
  open?: (page: Page) => Promise<void>;
  openPhone?: (page: Page) => Promise<void>;
  pad?: number;
  /** [state, drive, note, variants]. Default is always captured. */
  note: string;
  states: [PartSpec["states"][number]["state"], (page: Page) => Promise<unknown>, string][];
  /** Check ids, and the original's selectors they drive. */
  checks: string[];
  adapter?: Partial<Adapter>;
  /** Before a check on a fresh page (a trigger that only shows on hover). */
  prepare?: (page: Page) => Promise<void>;
  /** The defining file, a pattern for its line, and the component's name. */
  source: [string, RegExp, string];
  tagged?: string;
}

const M = "apps/meteor/client";
const DEFS: Def[] = [
  {
    screen: "room",
    part: "room-list",
    selector: SIDEBAR,
    openPhone: (p) => click(p, 'nav[aria-label="header"] button'),
    note: "The sidebar with #dispatch open and three unread direct messages",
    states: [
      ["hover", (p) => p.locator(`${SIDEBAR} a`).nth(2).hover(), "Pointer over the third room"],
    ],
    checks: ["focus-visible"],
    adapter: { part: SIDEBAR, trigger: "no-trigger", item: "a, [role=button]" },
    source: [`${M}/sidebar/Sidebar.tsx`, /const Sidebar = /, "Sidebar"],
  },
  {
    screen: "room",
    part: "room-header",
    selector: 'header:has([aria-label="Primary room actions"])',
    note: "The header of #dispatch",
    states: [
      [
        "hover",
        (p) => p.locator('[aria-label="Primary room actions"] button').nth(2).hover(),
        "Pointer over the third action",
      ],
    ],
    checks: ["tools-named", "one-tab-stop", "focus-visible"],
    adapter: {
      part: 'header:has([aria-label="Primary room actions"])',
      trigger: "no-trigger",
      item: '[aria-label="Primary room actions"] button',
    },
    source: [`${M}/views/room/Header/RoomHeader.tsx`, /const RoomHeader = /, "RoomHeader"],
    tagged: 'header:has([aria-label="Primary room actions"])',
  },
  {
    screen: "room",
    part: "composer",
    selector: COMPOSER,
    note: "Empty composer in #dispatch",
    states: [
      [
        "filled",
        (p) => p.locator(`${COMPOSER} textarea`).fill("Gate is open, boarding from berth 3."),
        '"Gate is open, boarding from berth 3." typed: Send turns on',
      ],
      ["hover", (p) => p.locator(`${COMPOSER} button[title="Bold"]`).hover(), "Pointer over Bold"],
    ],
    checks: ["tools-named", "group-named", "one-tab-stop", "focus-visible"],
    adapter: { part: COMPOSER, trigger: "no-trigger", item: "[role=toolbar] button" },
    source: [
      "packages/ui-composer/src/MessageComposer/MessageComposer.tsx",
      /const MessageComposer\b|function MessageComposer\b/,
      "MessageComposer",
    ],
  },
  {
    screen: "room",
    part: "thread-message",
    selector: MSG,
    note: "A message with one reaction and a three-reply thread",
    states: [
      [
        "hover",
        (p) => p.locator(MSG).hover(),
        "Pointer over the message: its action toolbar appears",
      ],
    ],
    checks: ["focus-visible"],
    adapter: { part: MSG, trigger: "no-trigger", item: "button, [role=button]" },
    source: [
      `${M}/components/message/variants/RoomMessage.tsx`,
      /const RoomMessage = /,
      "RoomMessage",
    ],
  },
  {
    screen: "message-actions",
    part: "message-actions",
    selector: MENU,
    pad: 0,
    open: async (p) => {
      await p.locator(MSG).hover();
      await click(p, MORE);
    },
    note: "Trigger pressed: the More menu of a message, opened with a click",
    states: [
      [
        "hover",
        (p) => p.locator(`${MENU} [role="menuitem"]`).nth(3).hover(),
        "Pointer over the fourth action",
      ],
    ],
    checks: [
      "open-focuses-first",
      "arrow-down-moves",
      "arrow-up-moves",
      "highlight-announced",
      "escape-closes",
      "escape-restores-focus",
    ],
    adapter: {
      part: MENU,
      trigger: MORE,
      item: '[role="menuitem"]',
      highlighted: '[role="menuitem"]:focus',
    },
    prepare: (p) => p.locator(MSG).hover(),
    source: [
      `${M}/components/message/toolbar/MessageToolbarActionMenu.tsx`,
      /const MessageToolbarActionMenu = /,
      "MessageToolbarActionMenu",
    ],
    tagged: MENU,
  },
  {
    screen: "emoji-picker",
    part: "emoji-picker",
    selector: EMOJI,
    pad: 0,
    open: (p) => click(p, `${COMPOSER} button[title="Emoji"]`),
    note: "Opened from the composer: search focused, Smileys & People below",
    states: [
      [
        "filled",
        (p) => p.locator(`${EMOJI} input`).fill("boat"),
        '"boat" typed: matching emoji only',
      ],
      ["hover", (p) => p.locator(`${EMOJI} button`).nth(24).hover(), "Pointer over an emoji"],
    ],
    checks: ["open-focuses-input", "escape-closes", "escape-restores-focus", "focus-visible"],
    adapter: {
      part: EMOJI,
      trigger: `${COMPOSER} button[title="Emoji"]`,
      input: `${EMOJI} input`,
      item: "button",
    },
    source: [
      "packages/ui-emoji-picker/src/components/EmojiPicker.tsx",
      /const EmojiPicker\b|function EmojiPicker\b/,
      "EmojiPicker",
    ],
  },
  {
    screen: "user-info",
    part: "user-info",
    route: `${ROOM}/user-info/mateo.silva`,
    ready: 'button:has-text("Direct message")',
    selector: PANEL,
    note: "Mateo Silva's profile beside #dispatch",
    states: [
      [
        "hover",
        (p) => p.locator('button:has-text("Direct message")').hover(),
        "Pointer over Direct message",
      ],
    ],
    checks: ["focus-visible"],
    adapter: { part: PANEL, trigger: "no-trigger", item: "button" },
    source: [
      "packages/ui-client/src/components/UserInfo/UserInfo.tsx",
      /const UserInfo\b|function UserInfo\b/,
      "UserInfo",
    ],
  },
  {
    screen: "directory",
    part: "directory-table",
    route: "/directory/channels",
    ready: "table tbody tr",
    selector: "table",
    note: "Channels, sorted by name",
    states: [
      ["hover", (p) => p.locator("table tbody tr").nth(1).hover(), "Pointer over the second row"],
    ],
    checks: ["focus-visible"],
    adapter: { part: "table", trigger: "no-trigger", item: "th, tbody tr" },
    source: [
      `${M}/views/directory/tabs/channels/ChannelsTable/ChannelsTable.tsx`,
      /const ChannelsTable = |function ChannelsTable/,
      "ChannelsTable",
    ],
    tagged: "table",
  },
  {
    screen: "create-channel",
    part: "create-channel",
    selector: "dialog .rcx-modal__inner",
    pad: 0,
    open: async (p) => {
      await click(p, 'button[aria-label="Create new"]');
      await click(p, '[role="menuitem"]:has-text("Channel")');
    },
    note: "Opened from Create new: name focused, Private on",
    states: [
      [
        "filled",
        (p) => p.locator('dialog input[type="text"]').first().fill("night-crossings"),
        '"night-crossings" typed in Name',
      ],
      ["open", (p) => click(p, "dialog >> text=Advanced settings"), "Advanced settings unfolded"],
    ],
    checks: ["dialog-named", "focus-trapped", "escape-closes", "focus-visible"],
    adapter: { part: "dialog", trigger: "[data-kz-trigger]", item: "button" },
    prepare: async (p) => {
      await click(p, 'button[aria-label="Create new"]');
      await p
        .locator('[role="menuitem"]:has-text("Channel")')
        .first()
        .evaluate((el) => el.setAttribute("data-kz-trigger", ""));
    },
    source: [
      `${M}/navbar/NavBarPagesGroup/actions/CreateChannelModal.tsx`,
      /const CreateChannelModal = /,
      "CreateChannelModal",
    ],
    tagged: "dialog",
  },
  {
    screen: "search",
    part: "room-search",
    selector: '[role="search"]',
    open: async (p) => {
      await p.locator('[role="search"] input').click();
      await p.waitForTimeout(500);
    },
    note: "The top bar's search field, focused",
    states: [
      [
        "filled",
        (p) => p.locator('[role="search"] input').fill("ti"),
        '"ti" typed: one room listed below',
      ],
    ],
    checks: ["focus-visible"],
    adapter: { part: '[role="search"]', trigger: "no-trigger", item: "input" },
    source: [`${M}/navbar/NavBarSearch/NavBarSearch.tsx`, /const NavBarSearch = /, "NavBarSearch"],
    tagged: '[role="search"]',
  },
  {
    screen: "status-menu",
    part: "status-menu",
    selector: MENU,
    pad: 0,
    open: (p) => click(p, 'button[aria-label="User menu"]'),
    note: "Trigger pressed: the user menu, the current status checked",
    states: [["hover", (p) => p.locator(`${MENU} >> text=away`).hover(), "Pointer over away"]],
    checks: [
      "arrow-down-moves",
      "arrow-up-moves",
      "highlight-announced",
      "escape-closes",
      "escape-restores-focus",
    ],
    adapter: {
      part: MENU,
      trigger: 'button[aria-label="User menu"]',
      item: '[role^="menuitem"]',
      highlighted: '[role^="menuitem"]:focus',
    },
    source: [
      `${M}/navbar/NavBarSettingsToolbar/UserMenu/UserMenu.tsx`,
      /const UserMenu = /,
      "UserMenu",
    ],
    tagged: MENU,
  },
];

function spec(d: Def): PartSpec {
  const adapter: Adapter = { ...KIT_ADAPTER, ...d.adapter };
  const open = async (page: Page, variant: string) => {
    await ((variant === "phone" ? d.openPhone : undefined) ?? d.open)?.(page);
  };
  const overlay = !!d.open;
  const dark = ["light", "dark"] as const;
  return {
    site: "rocketchat",
    screen: d.screen,
    part: d.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route: d.route ?? ROOM,
    ready: d.ready ?? "footer textarea",
    open,
    pad: d.pad ?? 0,
    selector: () => d.selector,
    states: [
      { state: "default", variants: [...dark, "phone"], note: d.note },
      ...d.states.map(([state, drive, note]) => ({
        state,
        variants: [...dark],
        note,
        drive: async (p: Page) => void (await drive(p)),
      })),
    ],
    keyboard: d.checks.map((id) => ({
      id,
      check: CHECK_TEXT[id]!,
      run: async (page) => {
        await d.prepare?.(page);
        try {
          const r = await CHECKS[id]!(page, adapter);
          return { pass: r.pass, note: r.note?.slice(0, 200), observed: r.observed };
        } catch (error) {
          return { pass: false, note: String(error).split("\n")[0]!.slice(0, 200) };
        }
      },
    })),
    source: {
      path: d.source[0],
      line: d.source[1],
      component: d.source[2],
      tagged: d.tagged ?? `[data-kesai-src^="${d.source[0]}:"]`,
    },
    anatomy: [
      { element: "root", selector: d.selector, ...(overlay ? { trigger: "open" } : {}) },
      {
        element: "control",
        selector: `:is(${d.selector}) :is(button, input, textarea, a)`,
        trigger: "hover",
      },
    ],
    flow: {
      name: overlay ? "open-tab-escape" : "tab-through",
      frameSelector: d.selector,
      framePad: 16,
      steps: overlay
        ? [
            { key: "Enter", note: "Open it", run: async (p) => open(p, "light") },
            { key: "Tab", note: "Next control" },
            { key: "Escape", note: "Close", settleMs: 500 },
          ]
        : [
            {
              key: "Tab",
              note: "First stop",
              run: async (p) =>
                p
                  .locator(`:is(${d.selector}) :is(button, input, textarea, a, [tabindex="0"])`)
                  .first()
                  .focus(),
            },
            { key: "Tab", note: "Next control" },
          ],
    },
  };
}

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const failed: string[] = [];
for (const d of DEFS) {
  if (only.length && !only.includes(d.part)) continue;
  try {
    await runPart(spec(d));
  } catch (error) {
    failed.push(d.part);
    console.error(`[${d.part}] FAILED ${String(error).slice(0, 900)}`);
  }
}
if (failed.length) console.log(`failed: ${failed.join(" ")}`);
