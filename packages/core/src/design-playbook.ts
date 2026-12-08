// Kesai design playbook. Reviewed content served by `get_design_playbook` / `check_design` on
// the MCP server and rendered on kesai.dev/design, so the page shows exactly what agents get.
// Edit here, bump PLAYBOOK_VERSION, merge: Deploy MCP ships it to every connected agent and Deploy
// web updates the page.
//
// Three layers, kept separate on purpose so outputs don't converge on one new house look:
//   TELLS         patterns with broad evidence of reading as generated (universal or context-bound)
//   CONTEXT_RULES the same element is right or wrong depending on the screen
//   DIALS         style choices the agent sets from the brief, never defaults

export const PLAYBOOK_VERSION = "2026-12-07.v3.10";

/** How many checks `check_design` runs (apps/mcp checks.ts; a test keeps the two equal). */
export const CHECK_COUNT = 66;

export const AGGRESSIVENESS_LEVELS = ["subtle", "bold", "overhaul"] as const;
export type Aggressiveness = (typeof AGGRESSIVENESS_LEVELS)[number];

export interface AggressivenessGuide {
  label: string;
  when: string;
  structuralBar: string;
  rules: string[];
}

export const AGGRESSIVENESS_GUIDE: Record<Aggressiveness, AggressivenessGuide> = {
  subtle: {
    label: "Subtle (surgical polish)",
    when: "Targeted cleanup without moving layout blocks.",
    structuralBar:
      "Keep the existing layout skeleton and tokens; fix contrast, overlaps, clipping, slop marks and `check_design` fails.",
    rules: [
      "Preserve layout hierarchy; strip slop marks (dots, stripes, nested borders, icon tiles, extra subtitles) and clear all fails.",
    ],
  },
  bold: {
    label: "Bold (structural de-slop — default)",
    when: "Redesigning, un-slopping, or building a screen from scratch.",
    structuralBar:
      "No timid CSS tweaks. Transform ≥3 of: layout hierarchy, type scale, surface/shape, catalog components, clutter cuts.",
    rules: [
      "Audit BEFORE on existing UIs; tear down template KPI rows, card soup, icon tiles & 4–6px defaults around references.",
      "Clear BOTH `fail` and non-excepted `warn` in `check_design`; pass the 2-second Before/After squint test at 50% zoom.",
      "Zero tells ≠ appeal: inspect `imageLight`/`imageDark` in `compare_components`/`search_components` and build a visual focal point (preview, canvas/SVG, chart).",
    ],
  },
  overhaul: {
    label: "Overhaul (first-principles redesign)",
    when: "Full visual and architectural reset.",
    structuralBar:
      "Treat weak layout, card wrappers, and default tokens as disposable — but write a keep-list vs replace-list first so real brand assets (imagery, palette, offer) survive.",
    rules: [
      "Keep-list vs replace-list: protect real brand palette, hero photo/media, and working conversion copy via `specs.protectedBrand`; never strip warmth/imagery into a cold B&W wireframe without an equal or stronger replacement.",
      "Show 2–3 named contrasting directions for user sign-off (`approvedBy: 'user'`) before coding; resolve fails and non-excepted warnings in `check_design` (hygiene score, not visual appeal).",
    ],
  },
};

export const PATTERNS = [
  "dashboard",
  "settings",
  "table",
  "detail",
  "pricing",
  "onboarding",
  "auth",
  "landing",
  "docs",
  "chat",
  "search",
  "empty-state",
] as const;
export type Pattern = (typeof PATTERNS)[number];

export const MODES = ["platform", "website"] as const;
export type Mode = (typeof MODES)[number];

export const PRINCIPLES = [
  "Redesign structurally, never cosmetically. Unless `aggressiveness` is `subtle`, tear down sloppy layouts so Before vs After is unmistakable in two seconds.",
  "Correct is not finished. Avoiding tells alone reads anonymous; make one bold, visible decision from the domain or a reference.",
  "Point of view first: write who it is for, the one job, and what only this product does before touching pixels.",
  "Real references before pixels: study shipped product UI for the same pattern, then decide.",
  "Every visible value needs a reason; if removing it breaks nothing, remove it.",
  "Text earns its place: app UI shows labels and data (explanations in tooltips); never say the same thing twice.",
  "Composition before polish: width budget, grouping and hierarchy with realistic content, then borders, colour and motion.",
  "Done is not '0 fail, 6 warn': every state works on desktop and phone, fails and non-excepted warnings are resolved, and the upgrade is obvious.",
];

export interface Step {
  id: string;
  title: string;
  do: string[];
  output: string;
}

export const WORKFLOW: Step[] = [
  {
    id: "brief",
    title: "Brief",
    do: [
      "Who uses it, the one job they come to do, how often (daily tool vs one visit), and the mode: `platform` (in-product UI people work in) or `website` (pages that explain and convince).",
      "Name what this product does that a generic version would not (a domain object, verb, shortcut or piece of evidence). That is where distinctiveness comes from, not decoration.",
      "Set dials & aggressiveness (`subtle`|`bold`|`overhaul`). On existing UI, capture BEFORE and write a keep-list vs replace-list (`specs.protectedBrand` protects brand palette/imagery/radius).",
    ],
    output: "4–6 lines: user, job, frequency, mode, the distinctive thing, dials with reasons.",
  },
  {
    id: "references",
    title: "References",
    do: [
      "Call `find_references` with the query below (add `theme` if the brief fixes one). Open each `imageUrl`, read its `whyItWorks`, and pick 2–3 that differ from each other. For each, write one mechanism to carry over (not a skin) and one thing to leave out.",
      "Only if it returns no references (its `note` says so): `get_site()` to list real product teardowns, `get_site({ slug })` for the closest, and `find_components_like({ type })` for where real products use each part.",
      "Study, don't copy: never ship their screenshots, logos, copy or brand colours. Your brief decides what fits.",
    ],
    output:
      "References used as `site/screen` (as returned) with carry-over and leave-out for each.",
  },
  {
    id: "character",
    title: "Character",
    do: [
      "Decide ONE thing this screen does that a generic version would not, from the work itself or a reference's mechanism, never decoration, and inside the structure people expect (the pattern's Keep line: pricing keeps plan columns, a table keeps rows, settings keeps nav and sections, onboarding keeps steps): the key figure as the panel (one number far larger than the rest); one jump in scale; the action exactly where the need shows (re-assign beside the overloaded person); a list sorted by what needs attention; one confident colour that means something here.",
      "Record it as `specs.character` `{ decision, reason, hero?, accent? }` (`hero`: text of the figure that should be the largest type; `accent`: its #hex). check_design warns when it doesn't show.",
      "Avoid both the warm-serif tasteful default AND the monochrome brutalist default (white/ink/1-accent/giant-number/2px/hairlines); fit the audience (B2B vs SMB vs consumer).",
    ],
    output: "One decision with its reason, as specs.character.",
  },
  {
    id: "shape",
    title: "Shape",
    do: [
      "A user's `direction` decides; else derive ONE shape from the product's character and a named reference, not density (kesai.dev is dense and round): very rounded, sharp (0–2px) or a crisp middle, recognisable at normal size. Avoid both safe defaults (4–6px or square on everything); never mix two. Record `specs.shape` `{ style, radii?, from, reason }`.",
    ],
    output: "One shape style and its source, as specs.shape.",
  },
  {
    id: "composition",
    title: "Composition and identity",
    do: [
      "Arrange the screen and each component the way a reference does (what leads, grouping, actions beside their object). The job's surface leads; break the default skeleton (title + filters, KPI row, table left, chart right) and default card anatomy (label, number, delta pill, button far right) in at least one major placement. Record 2–3 decisions in `specs.composition` `[{ decision, from }]`.",
      "Do less: cut what doesn't serve the job (explainers under headings, repeated deltas, demo/state switchers in the product's controls); let spacing and empty space group things, not more cards.",
      "Entities get distinct marks: varied monograms for (fictional) companies, inline-SVG icons for channels, avatars for people, the product's logo and favicon. Inline SVG or data URIs; never a real brand as your customer.",
    ],
    output: "2–3 placement decisions with their references, as specs.composition.",
  },
  {
    id: "specs",
    title: "Commit to specs",
    do: [
      "Write the spec before code, starting from your main reference's measured `specs`: type sizes (usually 4–6), spacing steps, radius (from the Shape step), accent count (usually 1, plus status colours), fonts, density, and a component per part (each reference lists matched installable components).",
      "Each value gets a reason tied to the brief or a reference ('14px body: dense daily table, matches <reference>'). 'Library default' is not a reason; 'the default fits because…' is.",
      "Include `specs.character`, `shape`, `composition`, and `protectedBrand`. On `bold`/`overhaul` redesigns, show 2–3 named directions for user sign-off (`approvedBy: 'user'`) before coding.",
    ],
    output: "A spec block with a reason per value.",
  },
  {
    id: "components",
    title: "Build with real components",
    do: [
      "Use strong project primitives first, and actively replace clunky hand-rolled blocks or generic default cards with measured catalog components: `find_components_like` (what real products use), `compare_components` (measured size, primitives, licence), `search_components`; then `get_component_source` and keep the credit header.",
      "A pattern that appears on two sibling screens is one shared component, not two hand-made copies.",
    ],
    output: "Component per part, with why.",
  },
  {
    id: "compose",
    title: "Composition before polish",
    do: [
      "Budget the width first (navigation, working area, panels), then groups, then type roles. Put the main job in the first viewport at rest; summaries must not push the work below the fold.",
      "Use realistic content (long names, real numbers, many rows). Balanced demo data hides layout failures.",
      "Fix grouping and priority before touching borders, shadows or motion.",
    ],
    output: "A rendered screen with real content.",
  },
  {
    id: "states",
    title: "All states",
    do: [
      "Render empty, loading, error and long-content states (plus no-access, partial and stale where they exist). Empty is not 'icon in a circle + No data': it keeps the populated layout's height and offers one clear action.",
      "The user's own actions update immediately; spinners only for unknown-duration remote work.",
    ],
    output: "Each state rendered once.",
  },
  {
    id: "look",
    title: "Screenshot at real size",
    do: [
      "Desktop 1440×900, tablet 820×1180 and phone 390×844; light and dark if the product ships both. Look at the whole screen, then neighbours, then details at 100%.",
      "Cover every page and state you changed, not just the first one. Text must not shrink to fit: reflow instead.",
    ],
    output: "Screenshots per viewport × theme × changed screen.",
  },
  {
    id: "check",
    title: "Measure: check_design",
    do: [
      "Run the audit script on each rendered viewport/theme (`auditUrl` or `section: 'audit'`) and pass `audits`, `aggressiveness`, `pattern`, `mode`, `dials`, `references`, `specs`, `states`, `decisions` and `console` to `check_design`.",
      "Run at scroll top once settled (fonts/images loaded). It catches hidden overlaps, colliding cards, clipped/truncated text, chart label spills, uncued horizontal scroll, broken/stretched images and failed requests, naming CSS path + rect.",
      "No browser? Pass `selfReport` (scored at lower confidence).",
    ],
    output: "check_design verdict and findings.",
  },
  {
    id: "fix",
    title: "Fix and re-check",
    do: [
      "Fix failures and non-excepted warnings in order (task/structure before polish); never stop on `0 fail, N warn` at `bold`/`overhaul`. Re-render, re-audit, re-check until clean, then run the self-check.",
      "A check you deliberately keep needs an exception with a reason (`exceptions: ['card-row: KPI row is the job of this screen']`).",
    ],
    output: "Verdict `pass`, or exceptions with reasons.",
  },
  {
    id: "report",
    title: "Report",
    do: [
      "References used and what each changed. Your three most visible decisions as 'decision → mechanism → what the user gets'. Check results, exceptions, and what you could not verify (states, viewports, motion, real data).",
    ],
    output: "A short report the user can review.",
  },
];

export interface Dial {
  id: "density" | "expression" | "theme" | "shape";
  values: readonly string[];
  guide: Record<string, string>;
}

export const DIALS: Dial[] = [
  {
    id: "density",
    values: ["dense", "balanced", "airy"],
    guide: {
      dense: "Daily tools, tables, ops. Body 13–14px, rows 32–36px, spacing steps 4/8/12/16.",
      balanced: "Most product screens. Body 14–15px, rows 40–44px, spacing 4/8/12/16/24/32.",
      airy: "Occasional visits, websites, onboarding. Body 16–18px, generous section spacing (64–128px on websites).",
    },
  },
  {
    id: "expression",
    values: ["quiet", "balanced", "expressive"],
    guide: {
      quiet:
        "One accent used only for the primary action, selection and focus. Neutral surfaces, almost no shadow. Character from typography, spacing and content.",
      balanced: "One accent plus status colours; one deliberate visual moment per screen.",
      expressive:
        "Websites and launches. Up to 3 colours, a made visual (product fragment, drawn flow, real photo with depth), considered motion. Still no tells.",
    },
  },
  {
    id: "theme",
    values: ["light", "dark", "both"],
    guide: {
      light: "Separate surfaces with fill and spacing before borders.",
      dark: "Separate with lightness steps, not borders everywhere; keep text contrast ≥4.5:1 and avoid pure black on pure white glare.",
      both: "Check both. Separation can differ per theme (fill in dark, hairline in light); geometry stays the same.",
    },
  },
  {
    id: "shape",
    values: ["sharp", "soft", "round"],
    guide: {
      sharp: "0–2px everywhere: crisp, engineered; not picked for density.",
      soft: "A crisp, visibly rounded middle (e.g. 8–10px); never 4–6px by default.",
      round: "Pill actions, soft 16–24px containers; fits dense tools too.",
    },
  },
];

export interface Tell {
  id: string;
  group: "text" | "marks" | "structure" | "effects" | "template" | "type-colour" | "motion";
  name: string;
  looks: string;
  why: string;
  instead: string;
  scope: "universal" | "context";
  /** When the pattern is right (context tells) or the narrow exception (universal ones). */
  unless?: string;
  /** check_design check ids that measure it; empty = judge on the screenshot. */
  checks: string[];
}

export const TELLS: Tell[] = [
  // Text and copy
  {
    id: "eyebrow",
    group: "text",
    name: "Eyebrow above every heading",
    looks:
      "Small ALL-CAPS, wide-tracked label (or '01 /', '— HOW IT WORKS', an arrow) over each section title.",
    why: "Generators add a kicker to every block by reflex; it repeats the heading and turns every section into the same template.",
    instead:
      "Sentence-case heading alone. If a label is truly needed, use the product's own navigation name.",
    scope: "universal",
    unless:
      "A single deliberate kicker on a website hero when it carries information the heading does not.",
    checks: ["eyebrow"],
  },
  {
    id: "subtitle-stack",
    group: "text",
    name: "Heading + subtitle + description",
    looks:
      "Every block gets a title, a muted subtitle and a description; captions restate the visual's title; helper text under every control.",
    why: "Filling every slot is a template habit. People skim headings and visuals; restated text is noise.",
    instead:
      "One heading and at most one line of subtext, only when it adds information. Explanations go in tooltips.",
    scope: "universal",
    checks: ["subtitle-stack"],
  },
  {
    id: "said-twice",
    group: "text",
    name: "Same fact said twice",
    looks:
      "A value, then '+12% vs last week', then 'previous: 1,204', then a sentence restating the change.",
    why: "Redundancy reads as padding and makes the real comparison harder to find.",
    instead: "State each comparison once, next to the value it qualifies.",
    scope: "universal",
    checks: ["subtitle-stack"],
  },
  {
    id: "orphan-meta",
    group: "text",
    name: "Orphan labels and sprinkled pills",
    looks:
      "'Updated 2m ago' or '1 not measured' floating in a corner; 'New', 'Beta', version pills on many things; labels pinned onto images.",
    why: "Metadata without an owner looks decorative and makes people hunt for what it refers to.",
    instead:
      "Put text right next to the thing it describes, or remove it. Use a pill only for a state that changes.",
    scope: "universal",
    checks: ["badges"],
  },
  {
    id: "too-much-text",
    group: "text",
    name: "Text where it doesn't earn its place",
    looks:
      "Explanatory paragraphs in daily-use screens, tooltips duplicated as visible helper text, marketing headers inside the app.",
    why: "Daily users read nothing twice; each extra line pushes the work down.",
    instead:
      "App: labels and data, explanation one step away (tooltip, detail). Website: short, specific copy.",
    scope: "context",
    unless: "First-run, irreversible or compliance moments where reading is the task.",
    checks: ["text-economy"],
  },
  {
    id: "sentence-button",
    group: "text",
    name: "Sentence-length buttons",
    looks:
      "'Click here to get started with your workflow'; the reflexive 'Get started' + 'Learn more' pair everywhere.",
    why: "A label must say what pressing it does; a sentence is read, not recognised.",
    instead:
      "1–3 words naming the action ('Export CSV', 'Invite'). The explanation goes in a tooltip.",
    scope: "universal",
    checks: ["button-label"],
  },
  {
    id: "hype-copy",
    group: "text",
    name: "Hype vocabulary and AI rhythm",
    looks:
      "Transform, unlock, supercharge, seamless, effortless, elevate, empower, robust, delve, 'in today's fast-paced world', 'not just X, it's Y', rule-of-three lists, em-dash-heavy sentences.",
    why: "These words are the statistical centre of generated marketing copy; readers have learned to skip them.",
    instead: "Say what the product does, for whom, with a concrete noun and number.",
    scope: "universal",
    checks: ["hype-copy"],
  },
  {
    id: "fake-specificity",
    group: "text",
    name: "Fake specificity",
    looks:
      "'Trusted by 10,000+ teams', invented testimonials and stats, KPI tiles nobody measured, John Doe / Acme, 'Welcome back, User 👋'.",
    why: "Invented proof is the fastest way to lose trust, and placeholder people reveal the template.",
    instead:
      "Real data, real names (with permission) or nothing. Realistic sample data in demos, labelled as sample.",
    scope: "universal",
    checks: ["fake-specificity"],
  },
  // Separators, marks, icons
  {
    id: "dots",
    group: "marks",
    name: "Dot separators and status dots",
    looks:
      "'·' between metadata, coloured status dots, pulsing 'live' dots, a dot before a badge label.",
    why: "Now one of the most common generated marks; colour-only dots also fail people who can't tell the colours apart.",
    instead:
      "A word ('Live', 'Failed'), commas, or aligned columns. If a dot stays, it sits next to a text label.",
    scope: "context",
    unless: "A single status dot paired with a text label in a dense list.",
    checks: ["dots"],
  },
  {
    id: "accent-stripe",
    group: "marks",
    name: "Thin accent lines",
    looks:
      "Coloured left border on cards, rows, quotes, callouts or steps; a thin coloured top line on cards; hairline gradient borders.",
    why: "The default way generators mark 'importance'; it adds a colour without adding meaning.",
    instead:
      "Mark selection with fill or text weight, status with a word. A line only when it shows a real order (a timeline connector).",
    scope: "universal",
    unless: "A connector that asserts a true sequence (activity timeline).",
    checks: ["accent-stripe"],
  },
  {
    id: "icon-tiles",
    group: "marks",
    name: "Icons in tinted squares, emoji and sparkles",
    looks:
      "Icon in a tinted rounded square or ringed circle on every feature/KPI; emoji as icons; ✨ for anything AI; coloured check circles on every bullet.",
    why: "Filler that makes every card look equally important and every product look the same.",
    instead:
      "Icon inline with the label at text size, or no icon. Show the real object (a product fragment, data, a screenshot).",
    scope: "universal",
    checks: ["icon-tiles"],
  },
  {
    id: "bare-delta",
    group: "marks",
    name: "Floating arrow deltas",
    looks: "'↑ 12%' in bare green or red text floating beside a number.",
    why: "Colour + arrow with no container reads as decoration and red-everywhere discourages.",
    instead:
      "One compact badge next to the value with the comparison period. Amber for a drop unless it is a real error.",
    scope: "context",
    unless:
      "Dense financial tables where signed, coloured numbers are the convention (still tabular and aligned).",
    checks: ["bare-delta"],
  },
  // Containers and structure
  {
    id: "nested-frames",
    group: "structure",
    name: "Frame inside a frame",
    looks:
      "A bordered table, list or grid inside a bordered card; a card in a card; an inner box that is mostly empty.",
    why: "Each border claims a boundary; two around the same content add weight and remove width without meaning.",
    instead: "One frame per section, with its title on the page above it.",
    scope: "universal",
    checks: ["nested-frames"],
  },
  {
    id: "everything-carded",
    group: "structure",
    name: "Everything in cards",
    looks: "Most of the content area inside bordered cards packed tight, even low-value blocks.",
    why: "When everything is a card nothing is grouped; borders replace hierarchy.",
    instead: "Group with spacing and headings; card only independent objects.",
    scope: "context",
    checks: ["carded"],
  },
  {
    id: "card-row",
    group: "structure",
    name: "Three-plus identical cards",
    looks:
      "Feature trio, KPI quartet or step cards: same size, same icon-title-text treatment, in one row.",
    why: "Equal treatment says equal importance, which is rarely true; it is the most recognisable generated layout.",
    instead:
      "Vary scale by importance: one large hero object, others smaller; or one container with rows.",
    scope: "context",
    unless:
      "True peers the user compares at a glance (e.g. a KPI row that is the job of the screen).",
    checks: ["card-row"],
  },
  {
    id: "stepper",
    group: "structure",
    name: "Numbered-circle steppers and wrong controls",
    looks:
      "1-2-3 circles joined by lines; segmented controls for views or lifecycle states; inputs stretched edge to edge of a dialog.",
    why: "Template furniture that asserts an order or a mode the task may not have; segmented controls are often misread.",
    instead:
      "'Step 2 of 4' text, real tabs or a labelled list; inputs sized to their expected content.",
    scope: "context",
    unless: "A genuinely linear flow where people need to see how far along they are.",
    checks: ["stepper"],
  },
  {
    id: "badge-rainbow",
    group: "structure",
    name: "Tinted pills for static metadata",
    looks: "Plan, 'Verified', category on every row in rainbow colours.",
    why: "Colour should signal something that changes; on every row it becomes noise and competes with real status.",
    instead: "Plain text for static metadata; colour only for state, and one hue per meaning.",
    scope: "context",
    unless: "A sparse card, where one colour badge adds welcome contrast.",
    checks: ["badges"],
  },
  {
    id: "dead-band",
    group: "structure",
    name: "Dead bands and squashed areas",
    looks:
      "Bento tiles with a big empty band, a small visual pinned to the bottom of a stretched tile, a squashed chart with empty space below.",
    why: "Stretching to fill a grid instead of sizing to content.",
    instead: "Size containers to content; let the grid follow the content, not the reverse.",
    scope: "universal",
    checks: ["dead-band"],
  },
  // Visual effects
  {
    id: "glow",
    group: "effects",
    name: "Glow, gradients and glass",
    looks:
      "Purple/blue gradients, gradient text on headlines, coloured glow under cards, neon borders, blurred colour blobs, aurora backgrounds, glass with no reason.",
    why: "The first-generation AI look; it reads as a template within a second.",
    instead:
      "Flat surfaces with a deliberate accent. If depth is needed, use one soft neutral shadow or a real photo/visual.",
    scope: "universal",
    unless: "An expressive website where one considered gradient is part of an established brand.",
    checks: ["purple-gradient", "gradient-text", "glow", "glass"],
  },
  {
    id: "pattern-bg",
    group: "effects",
    name: "Decorative backgrounds and loops",
    looks:
      "Faded dot/grid patterns with a radial mask, animated border beams, shimmer on buttons, marquee of logos.",
    why: "Motion and texture used to fill emptiness rather than to show something.",
    instead: "A made visual that shows the idea, or calm space.",
    scope: "universal",
    checks: ["pattern-bg"],
  },
  {
    id: "hard-seams",
    group: "effects",
    name: "Hard seams",
    looks:
      "A straight brightness step where sections meet; a shadow or gradient cut off by a clip edge; one light card pasted into a dark section.",
    why: "Shows the page was assembled from blocks rather than composed.",
    instead: "Blend visuals into their surroundings; keep one ground per region.",
    scope: "universal",
    checks: [],
  },
  {
    id: "uniform",
    group: "effects",
    name: "Uniform treatment on everything",
    looks:
      "Same shadow + border on every element; the same timid 4–6px radius on everything, or pill buttons on square cards; one spacing value everywhere; everything centred at one max-width.",
    why: "No rhythm, no decision: the default kit applied wholesale, or two kits stitched together.",
    instead:
      "A small spacing scale used with intent (tight inside groups, loose between); one chosen shape style (very rounded, sharp, or a deliberate middle) applied to everything.",
    scope: "universal",
    checks: ["uniform-shape", "shape-system", "spacing-scale"],
  },
  // Layout templates
  {
    id: "landing-template",
    group: "template",
    name: "The AI landing page",
    looks:
      "Pill badge → giant gradient headline → subtitle → two buttons → tilted screenshot → logo strip → 3 feature cards → testimonials → 3-tier pricing with 'Most popular' → FAQ → big CTA.",
    why: "When every section is in this order, the page could belong to any product.",
    instead:
      "Order sections by the visitor's questions for this product; show the product doing its job early.",
    scope: "universal",
    checks: ["landing-template"],
  },
  {
    id: "dashboard-template",
    group: "template",
    name: "The AI dashboard",
    looks:
      "'Welcome back 👋', four KPI cards with icon tiles and arrow deltas, one area chart, 'Recent activity', 'Upgrade to Pro' card; or its tidy cousin: title + filters, KPI row, table left and chart right, every card with label top-left, number below, badge beside, button far right.",
    why: "Decorative summaries take the first viewport instead of the user's main job.",
    instead:
      "Lead with the job (the queue, the table, the thing that needs action); summaries small and in context; arrange the screen and each component the way a reference does, actions beside their object.",
    scope: "universal",
    checks: ["dashboard-template", "summary-above-work", "entity-marks", "explainers"],
  },
  {
    id: "thin-empty",
    group: "template",
    name: "Thin empty states",
    looks: "Big icon in a circle + 'No data yet' + button, much shorter than the populated state.",
    why: "Generic, and the layout jumps when data arrives.",
    instead:
      "Same footprint as the populated state, a faded preview of what will appear, the cause and one clear action.",
    scope: "universal",
    checks: [],
  },
  {
    id: "settings-cards",
    group: "template",
    name: "One card per setting",
    looks:
      "Every field in its own card; toasts with icon + title + description for trivial saves; spinners for instant actions.",
    why: "Boxing each field multiplies borders and scroll; ceremony for small actions.",
    instead:
      "Grouped sections with a heading and aligned rows; inline confirmation; optimistic updates.",
    scope: "universal",
    checks: ["field-cards"],
  },
  // Type and colour
  {
    id: "type-noise",
    group: "type-colour",
    name: "Type without roles",
    looks:
      "Grey two-tone headings as decoration, tight tracking on body text, random monospace labels, too many sizes or weights, grey-on-grey low contrast, text shrunk to fit.",
    why: "Sizes and weights chosen per element instead of per role.",
    instead:
      "4–6 sizes with named roles, 2–3 weights, body ≥14px in apps (≥16px on websites), contrast ≥4.5:1.",
    scope: "universal",
    checks: ["type-scale", "min-text-size", "contrast", "gradient-text", "type-details"],
  },
  {
    id: "accent-count",
    group: "type-colour",
    name: "Too many accents, red for non-errors",
    looks: "3+ saturated hues for decoration, rainbow categories, red for drops and warnings.",
    why: "Colour stops meaning anything; red everywhere discourages.",
    instead:
      "1 accent (2 on expressive websites) plus status colours. Amber for drops, red only for real errors.",
    scope: "universal",
    unless: "Charts with categorical series (those are measured separately).",
    checks: ["accent-count"],
  },
  {
    id: "tasteful-default",
    group: "type-colour",
    name: "Second-generation 'tasteful AI' default",
    looks:
      "Serif display + nature photography + beige/soft neutrals + editorial index numbers + grain; the 'calm' sage, teal or terracotta palette on pale grey-green; or Inter + default icon set + default component colours with no decision behind them.",
    why: "Swapping one house style for another is still a default. It converges across products.",
    instead:
      "Let the brief, dials and chosen references drive the look, colour included (a hue the product could own, not the mood's stock palette); record why each font and colour fits this product.",
    scope: "context",
    unless: "The brief and references chose it, with a reason in the specs.",
    checks: ["tasteful-default", "default-kit"],
  },
  // Motion
  {
    id: "motion",
    group: "motion",
    name: "Motion everywhere",
    looks:
      "Fade-up and stagger on every element on scroll, hover-scale on every card, load animations in daily-use screens, choreography that delays the user's input.",
    why: "Motion stops signalling anything; content hidden until scroll also breaks screenshots, readers and reduced motion.",
    instead:
      "Animate only to orient, confirm or connect, 150–250ms, ease-out; the user's own actions respond at once.",
    scope: "universal",
    checks: ["motion"],
  },
];

export const CONTEXT_RULES = [
  "Colour badges: noise on a crowded card or on every row; welcome on a sparse card. Decide by how full the area already is.",
  "Filling space: never squash a chart to fit, and never stretch a container until it has an empty band. Judge the rendered result.",
  "Subtext under a heading: keep it only if it adds information. Overview screens usually need none.",
  "Plain lists: a bare list can be hard to scan and dull; improve the visual structure (alignment, grouping, one strong element) rather than adding boxes.",
  "One colour per cell: bend it when each series needs its own readable value at a glance (e.g. per-model scores).",
  "Connectors: lines, rails, numbers and nesting assert order or hierarchy. Name the relationship (set, sequence, tree, comparison) first; use a connector only if it is true.",
  "Container: page, dialog, sheet or inline. Reading, comparing and stepping through often wants a page with a way back; a dialog can guard a commitment. Follow sibling conventions.",
  "Website sections: when one reads as generic or 'all text', improve the visual (one large real object, the product's real look); cutting the copy usually makes it worse.",
  "Dense ≠ cramped: density has separate axes (type, control size, footprint, grouping); don't shrink them all together.",
  "Red is for real errors. Use amber for drops and warnings so the screen stays encouraging.",
];

export const SELF_CHECK = [
  "Any dot or '·' separator? Any thin accent line or coloured left stripe?",
  "Any frame inside a frame? Any card whose only job is to wrap a table?",
  "Is a value or comparison stated twice? Is there a second subtitle?",
  "A segmented control used for views or states? A numbered-circle stepper?",
  "Any squashed area or empty band? Any hard seam between sections?",
  "Red used for something that isn't a real error?",
  "Boring or barren: is there one visual reason to look? Three or more same-kind cards in a row?",
  "Could this section belong to any other product? What does it show that only this product would?",
  "Can you justify each choice? Anything waiting on a spinner that can update immediately? Any decorative motion?",
  "Is any button a sentence or unclear about what it does? Does it have a tooltip?",
  "Does the first viewport serve the main job, with the primary action visible without scrolling?",
  "Did text shrink anywhere to fit? Did you check every page and state you changed?",
  "At phone width: anything overlapping or cut off? Does every sideways table show a scroll cue?",
  "At `bold`/`overhaul`: at 50% zoom, is Before→After an unmistakable structural upgrade, not subtle CSS tweaks?",
];

export interface PatternGuide {
  job: string;
  /** The structure people expect from this kind of screen. Character works inside it, never
   *  by replacing it. */
  keep: string;
  structure: string[];
  avoid: string[];
  states: string[];
  components: string[];
  /** find_references query defaults */
  /** find_references query defaults; `pattern` when its taxonomy names it differently. */
  refs: { mode: Mode; density?: "dense" | "balanced" | "airy"; pattern?: string };
}

export const PATTERN_GUIDES: Record<Pattern, PatternGuide> = {
  dashboard: {
    job: "Answer 'what needs my attention now?' and get the user to act on it.",
    keep: "The working object (queue, table, the chart people compare) in the first viewport, with its filters above it.",
    structure: [
      "Lead with the working object (queue, table, alerts, the chart people actually compare); summaries are a shallow strip, not the first viewport.",
      "Group metrics by meaning, not one row of equal peers; keep label, value, unit and comparison period together.",
      "Charts: readable axis labels, units, comparison basis; never squashed; values reachable without precise hovering.",
      "Filters and date range visible where they apply; the active scope is always readable.",
    ],
    avoid: ["dashboard-template", "card-row", "icon-tiles", "bare-delta", "accent-count"],
    states: ["empty", "loading", "error", "long", "partial"],
    components: ["data-table", "chart", "tabs", "date-picker", "select", "badge"],
    refs: { mode: "platform", density: "dense" },
  },
  settings: {
    job: "Find one setting quickly, change it, and trust it saved.",
    keep: "A section nav beside grouped sections of label and control rows; destructive actions last.",
    structure: [
      "Sections with a heading and aligned label/control rows; a section nav for long pages.",
      "Inputs sized to their content; descriptions only where the setting is not self-explanatory.",
      "Save inline (optimistic) or one sticky save bar for forms; destructive actions grouped at the end, confirmed.",
    ],
    avoid: ["settings-cards", "subtitle-stack", "nested-frames", "sentence-button"],
    states: ["loading", "error", "saving", "no-access"],
    components: ["switch", "input", "select", "form", "dialog", "tabs"],
    refs: { mode: "platform", density: "balanced" },
  },
  table: {
    job: "Scan, compare and act on many rows.",
    keep: "One row per record under a header row, numbers right-aligned, filters and bulk actions above the rows.",
    structure: [
      "One frame (or none) with the title on the page; sticky header; numeric columns right-aligned with tabular figures; consistent alignment per column.",
      "Visible filters as chips, a count ('1–50 of 1,204'), sort state shown on the header; row actions next to the row, bulk actions next to the selection.",
      "Truncate with a tooltip, never wrap numbers; status as a word (optionally with a colour), not a bare dot.",
    ],
    avoid: ["nested-frames", "badge-rainbow", "dots", "bare-delta"],
    states: ["empty", "no-results", "loading", "error", "long", "selected"],
    components: ["data-table", "pagination", "dropdown-menu", "checkbox", "badge", "input"],
    refs: { mode: "platform", density: "dense" },
  },
  detail: {
    job: "Understand one object fully and act on it.",
    keep: "The object's name and status at the top, its fields grouped below, actions next to the object.",
    structure: [
      "Title with the key value (amount, status) in the header; primary action top-right; a clear way back.",
      "Properties as aligned label/value rows; activity as a true timeline (a connector is right here because order is real).",
      "Related objects linked, not duplicated.",
    ],
    avoid: ["nested-frames", "subtitle-stack", "said-twice"],
    states: ["loading", "error", "not-found", "long"],
    components: ["breadcrumb", "tabs", "timeline", "badge", "dropdown-menu"],
    refs: { mode: "platform", density: "balanced" },
  },
  pricing: {
    job: "Let a visitor pick a plan with confidence.",
    keep: "Plans side by side as comparable columns at desktop, each price at the same height, the full comparison below.",
    structure: [
      "Plans as columns only if they are comparable; the differences are the content (limits, seats, support), not icons.",
      "One recommended plan marked by position or a word, not a glowing card; billing toggle with the saving stated once.",
      "A comparison table for details; FAQ only for real objections.",
    ],
    avoid: ["glow", "card-row", "fake-specificity", "hype-copy", "icon-tiles"],
    states: ["monthly", "yearly", "phone"],
    components: ["tabs", "switch", "table", "accordion", "button"],
    refs: { mode: "website", density: "balanced" },
  },
  onboarding: {
    job: "Get a new user to the first real outcome fast.",
    keep: "Steps in order with visible progress, one task per step, and a way to skip or come back.",
    structure: [
      "Ask only what changes the next screen; offer good defaults and a way to skip.",
      "Progress as 'Step 2 of 4' or a short labelled list, not numbered circles; every step does real work.",
      "End on the product with their data in it, not a 'You're all set' card.",
    ],
    avoid: ["stepper", "subtitle-stack", "fake-specificity", "thin-empty"],
    states: ["error", "skip", "back", "resume"],
    components: ["form", "input", "radio-group", "progress", "button"],
    refs: { mode: "platform", density: "airy", pattern: "form" },
  },
  auth: {
    job: "Sign in or sign up without friction or doubt.",
    keep: "One focused form, the main sign-in method first, alternatives below it, the sign in / sign up switch near the submit.",
    structure: [
      "One column, the provider buttons and email field visible at once; labels above inputs; errors next to the field.",
      "Password managers and paste work; show-password toggle; clear link between sign-in and sign-up.",
      "Brand side panel optional; never a gradient blob or invented testimonial.",
    ],
    avoid: ["glow", "fake-specificity", "subtitle-stack", "hype-copy"],
    states: ["error", "loading", "magic-link-sent", "phone"],
    components: ["input", "button", "form", "separator"],
    refs: { mode: "website", density: "balanced" },
  },
  landing: {
    job: "Make a visitor understand what this is, believe it, and try it.",
    keep: "Headline and product in the first screen, then sections answering the visitor's next questions.",
    structure: [
      "Plain headline (what it does, for whom); real product UI or made visual in the first viewport.",
      "Order sections by visitor questions, one idea + visual each; vary scale and rhythm.",
      "One specific primary CTA ('Start a free audit'), not a generic pair.",
    ],
    avoid: [
      "landing-template",
      "glow",
      "eyebrow",
      "card-row",
      "hype-copy",
      "fake-specificity",
      "tasteful-default",
    ],
    states: ["phone", "tablet", "dark", "reduced-motion"],
    components: ["navigation-menu", "button", "accordion", "tabs"],
    refs: { mode: "website", density: "airy" },
  },
  docs: {
    job: "Find the answer and copy the working code.",
    keep: "A navigation tree, the article with headings and code samples, and an on-page outline.",
    structure: [
      "Left nav by task, content column at a readable measure (60–80ch), on-page TOC on wide screens.",
      "Code blocks with copy and the language; callouts rare and without coloured left stripes.",
      "Search always reachable (⌘K).",
    ],
    avoid: ["accent-stripe", "subtitle-stack", "too-much-text"],
    states: ["long", "phone", "search-empty"],
    components: ["command", "tabs", "code-block", "scroll-area"],
    refs: { mode: "website", density: "balanced" },
  },
  chat: {
    job: "Ask, read the answer, act on it.",
    keep: "Messages in one column, newest last, with the composer at the bottom.",
    structure: [
      "Composer always reachable; messages at a readable measure; the assistant's answer is the hero, not bubbles.",
      "Context attached visibly (chips the user can remove); actions on the result where the next question appears.",
      "Streaming shows progress at once; stop and retry visible.",
    ],
    avoid: ["icon-tiles", "glow", "motion", "fake-specificity"],
    states: ["empty", "streaming", "error", "long", "phone"],
    components: ["textarea", "scroll-area", "tooltip", "dropdown-menu"],
    refs: { mode: "platform", density: "balanced" },
  },
  search: {
    job: "Type, see relevant results instantly, open one.",
    keep: "The query on top, results as a list of titles with snippets, filters beside or above them.",
    structure: [
      "Input with focus on open; results grouped by type with the match highlighted; keyboard navigation and shortcuts shown.",
      "Recent and suggested items when empty; 'no results' explains and offers the next step.",
    ],
    avoid: ["icon-tiles", "badge-rainbow", "motion"],
    states: ["empty", "no-results", "loading", "error", "long"],
    components: ["command", "input", "popover", "kbd"],
    refs: { mode: "platform", density: "dense" },
  },
  "empty-state": {
    job: "Explain why it is empty and what to do next.",
    keep: "The populated layout's frame, with the reason and one action where the content will appear.",
    structure: [
      "Same footprint as the populated state, ideally a faded preview of the real content.",
      "Say the cause (no records, no matches, no access, not set up) and offer one action that fixes it.",
    ],
    avoid: ["thin-empty", "icon-tiles", "hype-copy"],
    states: ["no-records", "no-results", "no-access", "error"],
    components: ["button", "skeleton"],
    refs: { mode: "platform", density: "balanced" },
  },
};

export const MODE_GUIDE: Record<Mode, string[]> = {
  platform: [
    "People come back daily to do work: optimise for accuracy, scanning and speed. Not a marketing presentation.",
    "Labels and data on screen, explanation one step away. Familiar controls are good when people understand them.",
    "Immediate feedback for the user's own actions; motion only to orient, confirm or connect.",
  ],
  website: [
    "Visitors decide in seconds: make the offer, proof and next action obvious.",
    "Expressive is allowed, tells are not; one strong visual idea per section beats many effects.",
    "Specific, truthful copy; zero tells ≠ appeal — check `imageLight`/`imageDark` previews and anchor with real product UI, canvas/SVG, or live data visuals.",
  ],
};

export interface Calibration {
  id: string;
  case: string;
  expect: string;
}

/** Judgment cases (written scenarios, generalised). Use them to calibrate, including what NOT to flag. */
export const CALIBRATION: Calibration[] = [
  {
    id: "good-screen",
    case: "A frequently used list with a standard sidebar, clear title, compact table, visible active filters, readable metadata, consistent row actions, an inline recoverable error and a sparing accent.",
    expect: "Keep it. No redesign needed to be 'less generic'. Report what you retained and why.",
  },
  {
    id: "correct-but-anonymous",
    case: "A settings page with grouped rows, one accent, no tells and every check passing, that could belong to any product: nothing on it comes from what this team actually configures.",
    expect:
      "Keep the structure. Add one Character decision from the domain (e.g. the setting people change most sits first with its effect shown inline); don't add decoration.",
  },
  {
    id: "quiet-wrong-priority",
    case: "Neutral, tasteful screen whose first viewport is four equal summary cards; the list the analyst came for is below; the summaries repeat the list's toolbar.",
    expect: "Shrink or remove the summaries so the list leads. Not a colour or font problem.",
  },
  {
    id: "sparse-but-harder",
    case: "A redesign removes filter chips, column labels and secondary text, shows status by colour only and hides rename/clear behind hover. Excellent spacing.",
    expect:
      "Worse, despite looking cleaner: restore visible scope, labels and actions. Minimal ≠ simple.",
  },
  {
    id: "borrowed-power",
    case: "Three fixed filter facets replaced by a nested AND/OR rule builder copied from a well-known product.",
    expect: "Reject: the reference solved a different problem. Keep simple facets.",
  },
  {
    id: "slow-signature",
    case: "A save button morphs for 650ms before accepting another action; users edit many records a day; the backend finishes first.",
    expect:
      "Make the response immediate; keep at most a short confirmation that never blocks input.",
  },
  {
    id: "flattened-meaning",
    case: "Two different kinds of measurement are put in one strip of equal cards; numbers and labels are correct.",
    expect:
      "Restore the grouping: correct numbers with flattened grouping still communicate the wrong relationship.",
  },
  {
    id: "connector-order",
    case: "Items reviewed in any order are joined by a vertical rail with dots to show they 'belong together'.",
    expect:
      "The rail asserts a sequence that doesn't exist. Use a shared container, a count and per-item state.",
  },
  {
    id: "popup-chain",
    case: "Every step of a content flow is a tidy dialog, some opening a second view inside the same dialog.",
    expect: "Reading-heavy steps want a page with a way back; keep dialogs for short commitments.",
  },
  {
    id: "wrong-story",
    case: "A marketing tile for an automated fix spends its space on audit dates and a data-comparability warning. Precise, but the visitor can't see why to try it.",
    expect: "Change the story before polishing: show the before → after the feature produces.",
  },
  {
    id: "legit-kpi-row",
    case: "An operations screen whose job is watching four live counters, shown as four equal tiles with plain labels and no icons.",
    expect:
      "Keep it: the row is the job. Record an exception for card-row with that reason; still check contrast and tabular figures.",
  },
  {
    id: "decent-marketing-aggressive",
    case: "An existing SMB lead-gen landing page with warm paper background, a real hero photo, coloured section bands, and working conversion copy; the user says 'be aggressive'.",
    expect:
      "Write a keep-list (hero photo, warmth, brand palette, offer) vs replace-list (cluttered cards, weak hierarchy, slop marks) first and protect brand tokens in specs.protectedBrand; propose 2–3 contrasting directions for user approval before coding. Never strip the page into a cold B&W wireframe just to chase a zero-tell score.",
  },
];
