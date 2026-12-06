// Dev only: a kit and its verification in B's contract shape (`partKitSchema`,
// `partVerificationSchema` in @cc/core/sites), so the part page's "Get it" and "Check it" steps
// can be built before D (kits) and E (verification) publish real records. FIXTURE DATA: the
// registry URL, files and every score below are placeholders, not results. The local loader
// attaches them only to parts whose rows carry no kit; production never imports this module.
// Delete an entry once its real record lands.
import type { KitRenderRow, PartKit, PartVerification } from "./teardown.ts";

const CHECK_IDS = [
  "open-focuses-input",
  "arrow-down-moves",
  "arrow-up-moves",
  "highlight-announced",
  "enter-runs",
  "escape-closes",
  "escape-restores-focus",
  "tab-reaches-all",
  "focus-visible",
] as const;

/** The two checks Twenty's own menu fails (its a11y record), and so the kit fixes. */
const ORIGINAL_FAILS: Record<string, string> = {
  "highlight-announced": "The highlight is visual only; nothing tells a screen reader",
  "escape-restores-focus": "After Escape, focus goes to the page instead of the Filter button",
};

const at = "2026-12-07T10:00:00.000Z";

const STATES = ["default", "selected", "hover", "focus", "open", "filled"] as const;

export const KIT_FIXTURES: Record<
  string,
  { kit: PartKit; verification: PartVerification; kitRenders: KitRenderRow[]; summary?: string }
> = {
  "twenty/companies/command-menu": {
    kit: {
      kind: "rebuild",
      licence: "MIT",
      basis: { library: "shadcn", item: "command" },
      registryUrl: "https://kits.kesai.dev/twenty/command-menu.json",
      installCmd: "npx shadcn@latest add https://kits.kesai.dev/twenty/command-menu.json",
      files: ["components/kesai/twenty-command-menu.tsx"],
      fixes: [
        {
          check: "highlight-announced",
          note: "Rows are options in a listbox; the field points at the highlighted one",
        },
        {
          check: "escape-restores-focus",
          note: "Closing puts focus back on the control that opened the menu",
        },
      ],
      credit:
        "Layout and behaviour from Twenty's command menu; written from a spec, no Twenty code",
      cleanRoom: { specPath: "tools/kits/twenty/command-menu/SPEC.md", builderSawSource: false },
    },
    verification: {
      behaviour: {
        passed: 9,
        total: 9,
        checks: CHECK_IDS.map((id) => ({ id, pass: true })),
      },
      visual: {
        score: 0.93,
        perState: [
          { state: "default", variant: "light", score: 0.95 },
          { state: "selected", variant: "light", score: 0.94 },
          { state: "hover", variant: "light", score: 0.94 },
          { state: "focus", variant: "light", score: 0.92 },
          { state: "open", variant: "light", score: 0.91 },
          { state: "filled", variant: "light", score: 0.93 },
        ],
      },
      against: "kit",
      checkedAt: at,
      original: {
        behaviour: {
          passed: 7,
          total: 9,
          checks: CHECK_IDS.map((id) =>
            ORIGINAL_FAILS[id] ? { id, pass: false, note: ORIGINAL_FAILS[id] } : { id, pass: true },
          ),
        },
        against: "original",
        checkedAt: at,
      },
    },
    // The part line in plain words. Not in the contract yet (asked of B/A); copy from the coordinator.
    summary: "A search-and-run panel docked to the right edge.",
    // No kit renders yet: placeholders reuse Twenty's own captures and say so on the page.
    kitRenders: STATES.map((state) => ({ state, variant: "light", placeholder: true })),
  },
};
