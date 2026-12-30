// Curated UX interaction and behavior craft rules for real product UI.
// Surfaced automatically by `get_design_playbook({ pattern })`, `get_design_playbook({ section: "ux" })`,
// and `find_references`, so agents get interaction behavior taste alongside visual references.

import type { Pattern } from "./design-playbook.ts";

export type UxRuleScope = Pattern | "global";

export interface UxRule {
  id: string;
  scope: UxRuleScope;
  title: string;
  /** Concrete behavioral rule to implement. */
  rule: string;
  /** Why this behavior separates crafted software from AI slop. */
  why: string;
  /** Anti-pattern to avoid. */
  avoid: string;
}

export const UX_RULES: readonly UxRule[] = [
  // ---------------------------------------------------------------------------
  // Global interaction micro-craft
  // ---------------------------------------------------------------------------
  {
    id: "global-optimistic-undo",
    scope: "global",
    title: "Optimistic updates with undo over modal confirmations",
    rule: "Apply reversible actions (archive, favorite, status toggle, reorder, soft-delete) immediately in UI state with an undo toast (5s); reserve blocking confirmation dialogs strictly for irreversible destructive actions.",
    why: "Instant feedback makes apps feel 10x faster; confirmation fatigue trains users to blindly click OK even when an action is actually dangerous.",
    avoid:
      "Blocking 'Are you sure?' modals on every archive/delete or freezing the UI behind a spinner on simple toggles.",
  },
  {
    id: "global-spinner-delay",
    scope: "global",
    title: "Delay loading indicators by 150ms and match final geometry",
    rule: "Never flash a spinner or skeleton for sub-150ms responses; when loading exceeds 150ms, render skeletons whose heights and columns match the final content to prevent layout shift.",
    why: "Sub-150ms flashes feel jittery and slower than waiting quietly; mismatched skeletons cause jarring vertical jumps.",
    avoid:
      "Full-page centered spinners or generic equal-height grey bars that jump when real rows load.",
  },
  {
    id: "global-disabled-reason",
    scope: "global",
    title: "Explain why an action is unavailable",
    rule: "Avoid silently disabled buttons with no explanation; either keep the button clickable and show inline validation on submit, or pair a disabled control with a concise tooltip/caption stating the missing prerequisite.",
    why: "Silent greyed-out buttons force users to hunt across the form guessing which field is invalid or which permission is missing.",
    avoid: "Unexplained `disabled={true}` submit buttons with zero hint.",
  },
  {
    id: "global-focus-escape",
    scope: "global",
    title: "Predictable keyboard focus, Escape, and restoration",
    rule: "Trap focus inside open modals/drawers/palettes, close the topmost layer on Escape, and restore focus to the exact trigger element when it closes.",
    why: "Power users navigate work tools by keyboard; lost focus drops them back to the top of the page.",
    avoid: "Custom div popovers that ignore Escape or drop focus to `document.body` on close.",
  },

  // ---------------------------------------------------------------------------
  // AI Chat & Agent Workspaces
  // ---------------------------------------------------------------------------
  {
    id: "chat-scroll-stickiness",
    scope: "chat",
    title: "Sticky auto-scroll that yields immediately to manual scroll",
    rule: "Follow streamed tokens to the bottom only while the user is pinned near the bottom; the instant the user scrolls up to read earlier output, pause auto-scroll and reveal a 'Jump to latest' pill.",
    why: "Fighting the user's scrollbar during streaming is the #1 frustration in AI chat interfaces.",
    avoid: "Unconditional `scrollIntoView` on every streamed token chunk.",
  },
  {
    id: "chat-streaming-cancel",
    scope: "chat",
    title: "Always expose Stop / Cancel and preserve partial output",
    rule: "Swap the Send button into a clear Stop button (and bind Escape when focused) while generating, keeping any partial text streamed so far visible rather than wiping the turn.",
    why: "Users spot wrong directions in the first two seconds; cancelling cleanly saves latency, tokens, and patience.",
    avoid:
      "Locking the composer with a disabled spinner or discarding the partial response on abort.",
  },
  {
    id: "chat-tool-provenance",
    scope: "chat",
    title: "Collapse tool calls into compact provenance strips",
    rule: "Show agent tool executions as scannable one-line status chips (tool name + target + duration/state) that expand on click to inspect raw arguments/output, never dumping megabytes of raw JSON into the prose stream.",
    why: "Builds trust in what the agent did without drowning the actual answer in debug logs.",
    avoid:
      "Inline raw JSON blobs or hiding tool actions completely behind a vague 'Thinking...' spinner.",
  },
  {
    id: "chat-empty-starters",
    scope: "chat",
    title: "Domain-specific starter prompts on a blank thread",
    rule: "On an empty conversation, center the composer with 3–4 realistic, clickable domain prompts that fill or send immediately instead of a blank screen or generic 'How can I help?' greeting.",
    why: "Teaches the product's real capabilities on first visit and eliminates blank-page paralysis.",
    avoid: "Empty white canvas or bloated marketing hero copy inside an app chat window.",
  },

  // ---------------------------------------------------------------------------
  // Dashboards & Analytics
  // ---------------------------------------------------------------------------
  {
    id: "dashboard-focal-hierarchy",
    scope: "dashboard",
    title: "Lead with one primary visualization, not 4 equal KPI cards",
    rule: "Establish a clear primary focal point (main trend chart, live funnel, or priority queue) backed by a global time-range/filter bar in the header; make KPI totals compact and subordinate with honest baseline comparisons (e.g. '+12% vs prior 7d').",
    why: "Four identical cards with big numbers and vague green arrows communicate zero narrative and read immediately as a generic AI template.",
    avoid:
      "Uniform 4-column stat-card grids with meaningless '+18%' deltas and no comparison window.",
  },
  {
    id: "dashboard-tabular-units",
    scope: "dashboard",
    title: "Tabular numerals, consistent precision, and direct hover readouts",
    rule: "Apply `font-variant-numeric: tabular-nums` to all metrics, axes, and table numbers; keep units aligned (`ms`, `%`, `$`) and show exact timestamp + series values on pointer hover without requiring clicks.",
    why: "Proportional digits jitter horizontally during updates and make vertical scanning harder.",
    avoid:
      "Mixing precision (e.g. `12.432%` next to `9%`) or hiding chart values behind click-only modals.",
  },

  // ---------------------------------------------------------------------------
  // Tables & Data Grids
  // ---------------------------------------------------------------------------
  {
    id: "table-url-state",
    scope: "table",
    title: "Sync filters, sort order, search, and pagination to the URL",
    rule: "Persist active filters, sort column/direction, search query, and page/cursor in URL query params so reload, Back button, and shared links restore the exact table view.",
    why: "Losing a carefully filtered view after opening a row and hitting Back destroys trust in data-heavy tools.",
    avoid: "Component-local `useState` for filters that resets on every navigation.",
  },
  {
    id: "table-filter-empty-distinction",
    scope: "table",
    title: "Distinguish zero-match filters from an empty dataset",
    rule: "When filters return 0 rows, display 'No matches for <active filters>' with a 1-click 'Clear filters' button—never the onboarding empty state telling the user to create their first item.",
    why: "Showing an onboarding empty state when data exists misleads users into thinking their data was deleted.",
    avoid:
      "One shared `rows.length === 0` branch for both brand-new workspaces and narrow filter queries.",
  },
  {
    id: "table-sticky-bulk-density",
    scope: "table",
    title: "Sticky headers, right-aligned numbers, and floating bulk bar",
    rule: "Keep column headers sticky during vertical scroll, right-align numeric/currency columns with `tabular-nums`, truncate long strings with title/tooltip, and reveal a compact selection action bar only when >=1 row is selected.",
    why: "Keeps dense tables readable at 50+ rows without permanently cluttering the toolbar with disabled bulk buttons.",
    avoid:
      "Center-aligned text columns, wrapped multi-line badges breaking row rhythm, or permanent disabled bulk toolbars.",
  },

  // ---------------------------------------------------------------------------
  // Search & Command Palettes
  // ---------------------------------------------------------------------------
  {
    id: "search-instant-keyboard",
    scope: "search",
    title: "Keyboard-first navigation with instant local + debounced remote results",
    rule: "Open with `Cmd/Ctrl+K` (and `/` when not typing in an input), highlight the first match immediately, support Up/Down/Enter/Esc without reaching for the mouse, and filter local commands synchronously while debouncing remote search (150–250ms).",
    why: "Command palettes exist for speed; requiring a mouse click or blocking local commands on a slow network request breaks muscle memory.",
    avoid:
      "Unfocused inputs on modal open, stale out-of-order async results overwriting newer keystrokes, or flat ungrouped lists.",
  },
  {
    id: "search-grouped-recovery",
    scope: "search",
    title: "Group results by entity type and handle zero matches cleanly",
    rule: "Group matches into scannable categories (Actions, Pages, Items) with max 3–5 per group, show recent items before typing, and offer clear recovery hints or fallback actions on zero matches.",
    why: "Grouped results let the eye jump straight to the right object type in <300ms.",
    avoid: "Blank empty modal before the first keystroke or an unlabelled 40-item scroll list.",
  },

  // ---------------------------------------------------------------------------
  // Settings & Forms
  // ---------------------------------------------------------------------------
  {
    id: "settings-dirty-save",
    scope: "settings",
    title: "Clear save model: explicit dirty bar or visible auto-save status",
    rule: "Never leave users wondering whether a change persisted: either auto-save toggles immediately with a subtle 'Saved' indicator, or show a sticky Save/Discard bar whenever multi-field forms become dirty.",
    why: "Ambiguous persistence causes lost edits or compulsive repeated clicks.",
    avoid:
      "Mixing silent auto-saving switches with an always-enabled 'Save' button at the bottom of the same card.",
  },
  {
    id: "settings-validation-timing",
    scope: "settings",
    title: "Validate on blur/submit, clear errors immediately on valid edit",
    rule: "Wait until blur or submit before showing field errors (never scream red on the first typed character), then clear the error live as soon as the user fixes it—and always preserve every typed value on server error.",
    why: "Premature errors feel hostile; delayed error clearing feels broken.",
    avoid:
      "Validating email format on keystroke 1 or resetting the form when an API call returns 4xx/5xx.",
  },
  {
    id: "settings-danger-zone",
    scope: "settings",
    title: "Isolate destructive actions with specific confirmation verbs",
    rule: "Place irreversible actions (delete workspace, revoke keys, transfer ownership) in a clearly separated Danger Zone and label confirmation buttons with the concrete verb ('Delete workspace'), never vague 'Confirm' or 'OK'.",
    why: "Spatial separation and explicit action labels prevent catastrophic misclicks.",
    avoid: "Putting Delete right next to Save in the same button row.",
  },

  // ---------------------------------------------------------------------------
  // Auth
  // ---------------------------------------------------------------------------
  {
    id: "auth-focused-hierarchy",
    scope: "auth",
    title: "Single-focus auth card with clear primary method and safe errors",
    rule: "Prioritize the primary sign-in method (SSO/OAuth/Passkey or email), autofocus the first input, support password managers (`autocomplete` attributes), toggle password visibility, and keep error copy specific without leaking account enumeration where security requires.",
    why: "Auth is a doorway, not a brochure—every extra link, tab, or marketing paragraph increases drop-off.",
    avoid:
      "Cluttered multi-column marketing chrome competing with the login form or breaking password-manager autofill.",
  },

  // ---------------------------------------------------------------------------
  // Detail Views & Drawers
  // ---------------------------------------------------------------------------
  {
    id: "detail-context-split",
    scope: "detail",
    title: "Separate primary content from structured metadata rail",
    rule: "Keep the main work surface (description, diff, editor, activity timeline) in the primary column and place compact editable properties (status, assignee, labels, timestamps) in a stable side rail or inspector.",
    why: "Separating narrative/activity from structured attributes keeps long records scannable without scrolling past 15 form fields.",
    avoid: "Dumping 20 metadata fields into a full-width vertical form above the actual content.",
  },
  {
    id: "detail-drawer-vs-page",
    scope: "detail",
    title: "Use drawers for quick inspection; full pages for deep multi-step work",
    rule: "Open slide-over drawers when users triage through a list (preserving list scroll position and supporting Up/Down next-item stepping); promote to a full shareable URL when the record needs deep editing, tabs, or side-by-side diffs.",
    why: "Keeps triage fast without cramming complex editors into a cramped 420px drawer.",
    avoid: "Nesting modals inside drawers or losing list position when closing a detail view.",
  },

  // ---------------------------------------------------------------------------
  // Onboarding & Empty States
  // ---------------------------------------------------------------------------
  {
    id: "onboarding-time-to-value",
    scope: "onboarding",
    title: "Show progress, allow skipping, and land on working sample data",
    rule: "Keep setup to <=3 short steps with visible step count and a clear Skip/Later escape hatch; pre-populate a realistic interactive example or template when helpful so the user experiences value before configuring 10 settings.",
    why: "Mandatory 7-step wizards lose >60% of signups before they ever see the product.",
    avoid:
      "Un-skippable survey walls or dropping users into an empty 0-data dashboard after signup.",
  },
  {
    id: "empty-state-actionable",
    scope: "empty-state",
    title: "Explain why it's empty and offer one concrete next action",
    rule: "Every empty state names what belongs here in 1–2 plain sentences and provides a single primary CTA (plus at most one secondary import/template action), styled calmly without oversized clipart.",
    why: "Turns dead ends into activation moments without visual bloat.",
    avoid: "Blank white space, bare 'No data' text, or 4 competing CTA buttons.",
  },

  // ---------------------------------------------------------------------------
  // Pricing
  // ---------------------------------------------------------------------------
  {
    id: "pricing-clear-decision",
    scope: "pricing",
    title: "Highlight one recommended tier and keep billing math transparent",
    rule: "Limit visible columns to 3–4 tiers, emphasize at most one recommended plan, show exact per-period savings when toggling monthly/annual (or interactive usage slider), and list incremental differences ('Everything in Pro, plus...') instead of repeating 25 identical checkmarks.",
    why: "Buyers compare *differences*, not walls of green checks; transparent limits reduce sales friction.",
    avoid:
      "Highlighting two tiers at once, hiding unit pricing behind 'Contact us' on self-serve plans, or 40-row ungrouped check matrices.",
  },

  // ---------------------------------------------------------------------------
  // Docs
  // ---------------------------------------------------------------------------
  {
    id: "docs-three-column-rhythm",
    scope: "docs",
    title: "Readable measure, copyable code with context, and sticky navigation",
    rule: "Hold body prose to 60–72ch between a scrollable sidebar tree and a sticky on-page TOC, put 1-click Copy + filename/language on every code block, and surface keyboard search (`Cmd+K`) prominently.",
    why: "Developers scan docs linearly for the exact snippet and jump via headings; wide 120ch prose and uncopyable code kill flow.",
    avoid:
      "Full-width prose stretching across 1440px monitors or code blocks without copy buttons and language tabs.",
  },

  // ---------------------------------------------------------------------------
  // Landing
  // ---------------------------------------------------------------------------
  {
    id: "landing-show-product-fast",
    scope: "landing",
    title: "Prove the product above the fold with one clear visual focal point",
    rule: "Pair a specific headline and single primary CTA with a real product visual, live demo, or concrete proof immediately above the fold; vary band rhythms and grounds down the page instead of repeating 3-card icon rows.",
    why: "Visitors decide in 3 seconds whether a tool is real; real UI proof beats abstract gradient blobs every time.",
    avoid: "Generic SaaS headline + 3 icon-in-a-box feature cards + 4 meaningless vanity stats.",
  },
];

/** Return pattern-specific UX interaction rules plus the global micro-craft rules when requested. */
export function uxRulesForPattern(pattern: Pattern, includeGlobal = true): UxRule[] {
  const specific = UX_RULES.filter((r) => r.scope === pattern);
  if (!includeGlobal) return specific;
  const global = UX_RULES.filter((r) => r.scope === "global");
  return [...specific, ...global];
}
