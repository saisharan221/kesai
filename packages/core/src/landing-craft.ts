// How shipped product homepages build their look, measured from their open-source code.
// Source: a December 2026 read of 18 homepages (code pinned below, plus a live render at 1440 and
// 390). Every rule cites at least two sites. The numbers come from tokens and stylesheets, not
// from screenshots, except where a site keeps its copy in a CMS (Firefox), which was measured live.

export interface CraftSite {
  name: string;
  repo: string;
  sha: string;
  licence: string;
}

/**
 * Which kind of landing page a rule is for. `product`: software (SaaS, developer tools, vertical
 * apps), in the crisp, animated, product-led look. `brand`: consumer and physical products, in an
 * ownable visual world taken from the product's domain. `both`: every landing page.
 */
export type LandingDirection = "product" | "brand";

export interface CraftRule {
  id: string;
  direction: LandingDirection | "both";
  /** One line a builder can act on. */
  rule: string;
  /** The measured numbers behind the rule, where there are any. */
  numbers?: string;
  /** What the sites actually do, by name. */
  evidence: string[];
}

export const LANDING_CRAFT_SITES: readonly CraftSite[] = [
  { name: "Midday", repo: "midday-ai/midday", sha: "5158731", licence: "AGPL-3.0" },
  { name: "OpenStatus", repo: "openstatusHQ/openstatus", sha: "ba75f3f", licence: "AGPL-3.0" },
  { name: "Supabase", repo: "supabase/supabase", sha: "84ac8a2", licence: "Apache-2.0" },
  { name: "Langfuse", repo: "langfuse/langfuse-docs", sha: "2d787b4", licence: "MIT" },
  { name: "Inbox Zero", repo: "elie222/inbox-zero", sha: "28b879f", licence: "AGPL-3.0" },
  { name: "Twenty", repo: "twentyhq/twenty", sha: "1f02081", licence: "AGPL-3.0" },
  { name: "Gleam", repo: "gleam-lang/website", sha: "1c924f4", licence: "Apache-2.0" },
  { name: "Godot", repo: "godotengine/godot-website", sha: "e458c00", licence: "MIT" },
  { name: "Mastodon", repo: "mastodon/joinmastodon", sha: "7fcc10c", licence: "none (study only)" },
  {
    name: "PostHog",
    repo: "PostHog/posthog.com",
    sha: "d0eeada",
    licence: "site licence forbids copying (study only)",
  },
  { name: "Firefox", repo: "mozmeao/springfield", sha: "86edd0b", licence: "MPL-2.0" },
  { name: "Svelte", repo: "sveltejs/svelte.dev", sha: "2f9ffe4", licence: "MIT" },
  { name: "Nuxt", repo: "nuxt/nuxt.com", sha: "b018927", licence: "MIT" },
  {
    name: "Vite",
    repo: "vitejs/vite",
    sha: "e6dcf98",
    licence: "MIT content, private theme (study only)",
  },
  {
    name: "Thunderbird",
    repo: "thunderbird/thunderbird-website",
    sha: "7743bee",
    licence: "MPL-2.0",
  },
  { name: "Zen Browser", repo: "zen-browser/www", sha: "9769d7c", licence: "MPL-2.0" },
  { name: "Immich", repo: "immich-app/static-pages", sha: "39ab11e", licence: "MIT" },
  { name: "Rallly", repo: "lukevella/rallly", sha: "0477ddc", licence: "AGPL-3.0" },
  { name: "Polar", repo: "polarsource/polar", sha: "d4ec8af", licence: "Apache-2.0" },
  { name: "Better Auth", repo: "better-auth/better-auth", sha: "c619e44", licence: "MIT" },
  { name: "Launch UI", repo: "launch-ui/launch-ui", sha: "9387bec", licence: "MIT" },
  { name: "HextaUI", repo: "preetsuthar17/hextaui", sha: "6896c83", licence: "MIT" },
  { name: "Magic UI", repo: "magicuidesign/magicui", sha: "2ef6969", licence: "MIT" },
  { name: "motion-primitives", repo: "ibelick/motion-primitives", sha: "120f64f", licence: "MIT" },
  { name: "Tailark", repo: "tailark/blocks", sha: "8139698", licence: "MIT" },
  { name: "cult-ui", repo: "nolly-studio/cult-ui", sha: "d71b142", licence: "MIT" },
];

export const LANDING_CRAFT: readonly CraftRule[] = [
  {
    id: "recurring-mark",
    direction: "both",
    rule: "Own one cheap mark and repeat it in at least 70% of sections, not only the hero. It is usually about 20 lines of CSS, not an illustration budget: a highlighter stroke, corner brackets, a hairline with a square marker, a shaped divider, one gradient word, a ruled frame with tick marks.",
    numbers: "≥70% of sections",
    evidence: [
      "Langfuse: the yellow highlighter is in 10 of 12 sections; corner brackets appear 16 times.",
      "OpenStatus: a hairline rule and a square status marker on every h2.",
      "Firefox: the Kit mascot is in 6 of 9 sections. Thunderbird: the gradient word 'Freedom' opens all 5 sections.",
      "Vite: a 1px ruled frame with tick marks encloses every section.",
      "Inbox Zero has no recurring mark and every feature row is heading, subtitle, image: it is the one that reads as a template.",
    ],
  },
  {
    id: "ration-art",
    direction: "brand",
    rule: "Heavy art (illustration, mascot, painting, 3D) goes in 3–4 moments only: the hero, one mid-page moment, the closer or footer. Between them, show the real product on a plain ground.",
    numbers: "3–4 art moments per page",
    evidence: [
      "Mastodon: characters only in the hero, one mid-page scene and the footer; its 4 feature rows are product UI on white.",
      "Gleam: the Lucy mascot only in the hero and the closer, real code in every row between.",
      "PostHog shows the opposite: art everywhere turned the homepage into an OS-desktop gimmick.",
    ],
  },
  {
    id: "one-method",
    direction: "brand",
    rule: "Pick one way of making the art and vary only the subject. Consistency comes from the method (one shader, one line weight, one photo treatment), not from repeating one picture.",
    evidence: [
      "Twenty: 18 different 3D objects, all drawn by one blue dash-halftone shader.",
      "Mastodon: 27 hand-drawn PNGs with one outline weight and flat fills.",
      "Gleam: one mascot drawing in 33 poses, kept in a pose folder.",
    ],
  },
  {
    id: "art-sets-the-seam",
    direction: "brand",
    rule: "Let the art define the layout instead of floating on it: the art sets the section's height and bleeds across the seam into the next section.",
    evidence: [
      "Mastodon: the hero height is the art's height (image height ÷ 2), anchored centre bottom.",
      "Twenty: the backdrop bleeds 40px past the hero (inset: -40px). Gleam: its waves overlap 5px into the next band.",
    ],
  },
  {
    id: "product-as-code",
    direction: "both",
    rule: "Show the real product, built in code with real rows, names, times and amounts, and run one story with a small cast through the sections. At least half the sections show the real product or real-world evidence. No generic gradient blobs or stock art; a product page's one owned signature visual is a separate thing (see signature-visual).",
    numbers: "≥50% of sections show the product or real evidence",
    evidence: [
      "OpenStatus: one fictional outage, starting 09:41, told across 7 steps by 25 hand-coded demo components.",
      "Midday: about 9,900 lines of animated product UI; how-it-works is 3 steps with the product doing each one.",
      "Supabase: real dashboard video. Nuxt: live code and real module download counts. Twenty: the app mock rendered as React at 1040×676.",
      "None of the strong SaaS sites uses a generic blob; where AI startups use a colour field or glow, it is one field tied to the product (Raycast's bands, Linear's horizon).",
    ],
  },
  {
    id: "human-inside",
    direction: "brand",
    rule: "Put something human or physical inside the product shot, not beside it: real photos in the app's timeline, a real person's portrait in the quote, the mascot on the actual UI.",
    evidence: [
      "Immich: real family photos fill the product screenshot.",
      "Zen Browser: the browser window floats over classical paintings.",
      "Thunderbird: real portraits of the people quoted. Firefox: the fox sits on the browser.",
    ],
  },
  {
    id: "colour",
    direction: "both",
    rule: "The page uses one hue in 3–5 steps plus about 4 neutrals. The accent appears in about 3 places. Any extra colour lives inside imagery, never in the page chrome.",
    numbers: "3–5 colours on the page; accent ≈3 uses",
    evidence: [
      "Firefox: 5 purple steps; the orange flame appears only in the mascot.",
      "Svelte: one orange on greys. Nuxt: one green on near-black. Midday: 5 warm greys and no brand hue at all.",
      "Langfuse: 8 warm greys plus one yellow. Zen: coral used exactly 3 times. Rallly: greys plus indigo-600.",
    ],
  },
  {
    id: "one-separator",
    direction: "both",
    rule: "Choose one way to separate sections and use it the whole way down: 1px hairlines, alternating colour bands, a shaped divider, or large rounded sheets. Shadows are near zero, and drop-shadowed card grids are not the structure.",
    evidence: [
      "All five SaaS sites divide with 1px rules, not colour bands.",
      "Immich alternates two bands; Thunderbird repeats one 75px chevron; Firefox uses 128px-radius sheets.",
      "Firefox, Vite and Nuxt have almost no shadows.",
    ],
  },
  {
    id: "type-scale",
    direction: "brand",
    rule: "Pick an end for the hero heading: expressive and large, or modest when the visual leads. Sans display type at 60px or more is set tight. A serif keeps its line height. Cap the measure so the headline breaks into 2 lines on purpose. The middle (56–72px, weight 700, a generic sans, no product proof) is the AI default.",
    numbers:
      "Expressive 80–128px or modest 36–64px. Sans ≥60px: line-height 0.9–1.1, tracking −0.02 to −0.05em. Serif: line-height ≈1.2, no negative tracking. h2 ≈ half the hero (24–36px on product sites). Body 16–18px, 18–22px when art carries the page.",
    evidence: [
      "Expressive: Zen 128px serif, Thunderbird 98px, Firefox 80px condensed at line-height 0.9.",
      "Modest: Gleam 36px, Rallly 44px at weight 500, Supabase 48px, Immich 64px.",
      "Nuxt 72px at −0.025em, Vite 60px at −0.05em; Svelte's serif keeps 1.2 and caps the measure at 9em.",
    ],
  },
  {
    id: "rhythm",
    direction: "both",
    rule: "Section spacing comes from one token with 2–3 steps, never set by hand per section. One container: a 1200–1440px frame with a 700–760px reading column. Media can break out of the text column; text does not.",
    numbers:
      "Section padding 40–64px mobile, 96–128px desktop. Frame 1200–1440px, reading column 700–760px.",
    evidence: [
      "Firefox 40→64px from one variable; Svelte 60→100px; Nuxt 64/96/128px; Midday 48/64/96px.",
      "Langfuse: 120px everywhere in an 840px column. Rallly: 64px everywhere.",
      "Firefox text widths are 6, 8 or 10 of 12 columns (696, 934, 1170px); Svelte prose is 760px.",
    ],
  },
  {
    id: "few-words",
    direction: "both",
    rule: "Few words in one recognisable voice. The visual explains; the words name it.",
    numbers:
      "Hero ≤30 words. Each section 25–60 words (80 at most). Whole page about 160–450 visible words.",
    evidence: [
      "Svelte: about 160 words on the whole homepage. Zen: about 165.",
      "Firefox hero about 25 words; Vite hero about 30. Immich and Firefox feature blocks 25–40 words each.",
      "Thunderbird's 150-word testimonial block is its weakest section.",
    ],
  },
  {
    id: "motion",
    direction: "both",
    rule: "Write one motion vocabulary down and reuse it: small, short, one shared easing, reveal once. Ambient loops are slow and tiny. Hover effects only on devices that hover. With reduced motion, show the finished state.",
    numbers:
      "Reveals move ≤10–20px over 0.3–0.7s, stagger 60–150ms, easing cubic-bezier(0.23, 1, 0.32, 1). Ambient: about 4px over 20s.",
    evidence: [
      "Nuxt: 10px rise over 0.5s, cubic-bezier(0.23,1,0.32,1), 100ms stagger. Rallly: the same easing, 60ms stagger, one motion file.",
      "Zen: 300ms, 20px, 4px blur, 150ms stagger. Langfuse: 700ms on 16px, revealed once.",
      "Thunderbird drifts its icons 4px over 20s. Twenty breathes its objects by 1.5%.",
      "Rallly shows the finished state under reduced motion; Firefox and Thunderbird switch animation off; Svelte and Nuxt gate hover with media queries.",
    ],
  },
  {
    id: "human-touch",
    direction: "brand",
    rule: "Add one hand-made detail in a second voice, once or twice on the page, never as a system: a handwritten note by the button, a single italic word, a 1° tilt, a commented optical fix.",
    evidence: [
      "Rallly: a handwritten 'It's free! No login required.' with a scribbled arrow.",
      "Zen: one serif italic word. Svelte: screenshots tilted −1° and −0.7°.",
      "Firefox: gradient steps written to fade 'like a feather, not a line'.",
    ],
  },
  {
    id: "signature-end",
    direction: "both",
    rule: "End with a signature, not a new slogan, and pick the one that suits this product: the hero promise repeated as the last call to action; the product's live demo in its finished state; one real customer's number; or the wordmark at a large size. The giant wordmark cropped by the footer is now overused in builds, so don't reach for it first. No new art at the end.",
    evidence: [
      "Midday: a 508px outlined wordmark cropped off the bottom of the footer.",
      "Supabase repeats its hero promise as the final call to action. Gleam closes with the hero's mascot.",
    ],
  },
  {
    id: "quarantine-retro",
    direction: "both",
    rule: "Keep pixel fonts, OS-window chrome and gag cut-outs off the homepage. Retro creeps in through fonts and metaphors first.",
    evidence: [
      "PostHog: Comic Sans in the stack and a desktop-OS metaphor took over the whole homepage.",
      "Twenty ships a pixel font but confines it to one joke window on the pricing page.",
    ],
  },
  {
    id: "saas-type",
    direction: "product",
    rule: "The headline has a voice, and calm sans is only one of them. Pick one: calm sans (72–80px, weight 500–600, tight, with a muted second line; 56–64px only with a declared reason), a display serif at weight 400 (80–112px), a heavy wide grotesk (88–112px), mono display (72–88px), uppercase grotesk (72–96px), or light and large (72–96px, weight 300). check_design fails a landing hero under 72px at 1440. Different products must not land on the same 48px Geist with a grey second line. Inter or Geist bold, centred and huge at default tracking is still the generic look.",
    numbers:
      "Calm 72–80px at −0.03 to −0.05em. Serif 80–112px weight 400. Heavy 88–112px weight 700–800. Mono 72–88px weight 400. Uppercase 72–96px. Light 72–96px weight 300. Body 15–16px.",
    evidence: [
      "Resend: Domaine serif 96px at weight 400. Granola: Quadrant serif 86px at 400. Mintlify: a serif at 50px/400.",
      "Greptile: Anybody 96px at 700. Warp: Azeret Mono 54px at 400. Factory: Geist 60px uppercase. ElevenLabs: 44px at weight 300.",
      "Calm sans: Linear 64px at 510 and −0.022em, Attio and Raycast 64px at 600, Polar 36px at 400. Both 2026-12-09 Kesai builds used 48px Geist plus a grey line and read as one page.",
    ],
  },
  {
    id: "saas-neutrals",
    direction: "product",
    rule: "Greys with no tint (or one warm paper), and one accent. Use it big once, in the signature visual (25–40% of the first screen is fine), and small everywhere else (1–3 elements per screen). Or break a dark page once with 2 solid colour cards. Never a purple-to-blue gradient, and never indigo or violet as the signature.",
    numbers:
      "Dark: hsl(0 0% 3.5%), 6.5%, 9.5%, 13%, text 46%. Light: #FFF, #FAFAFA, #171717, #666, hairline #EBEBEB. Accent such as oklch(0.70 0.19 45).",
    evidence: [
      "Polar's dark ramp is pure-grey hsl at 3.5/6.5/9.5/13/46% lightness.",
      "HextaUI and Launch UI both use an orange near oklch(0.70 0.19 45).",
      "Magic UI's components default to an orange-to-purple gradient, the most recognisable template tell.",
      "Raycast: red covers about 40% of the first screen in its bands and almost nothing else. Browserbase: #FF4F00 blocks behind the headline. Linear: lime and lavender quote cards are the only colour on #08090A.",
      "Light grounds are the majority: 17 of 21 AI and dev-tool homepages read in December 2026 are white or warm paper (Cursor #F7F7F4, Lovable oklch(0.985 0.003 85)).",
    ],
  },
  {
    id: "saas-hairlines",
    direction: "product",
    rule: "Structure with 1px hairlines at 6–10% alpha. A lifted card uses a ring shadow, not a heavy border or drop shadow. Mono only for 10–12px uppercase labels, tabs and indices (01–09), tracked 0.05–0.1em.",
    numbers: "Hairline 1px at 6–10% alpha. Ring: 0 0 0 1px rgb(0 0 0 / .06) plus two soft layers.",
    evidence: [
      "Polar and Linear divide with 1px low-alpha lines.",
      "cult-ui lifts cards with a soft ring shadow. Better Auth numbers its nine cells 01–09 in mono.",
    ],
  },
  {
    id: "saas-live-product",
    direction: "product",
    rule: "The hero picture is the real product, and it moves: split into 2–3 depth layers that drift on scroll, or running as a coded loop with real nouns and numbers (typing, a working state, the result). No generic purple blob or floating shape unrelated to the product; the one signature visual sits behind or beside the product, never instead of it. The loop starts only on screen, and under reduced motion shows the finished state.",
    numbers:
      "Typing 22ms per character, working 1.6s, result held 2.2s. Pipelines 850ms per step, held 2.6s.",
    evidence: [
      "Polar: its real dashboard cut into three layers that drift apart on scroll, plus live figures run by timer state machines.",
      "Hyprnote types with deliberate typos so the demo feels human.",
      "Linear, Vercel and Raycast all lead with the product itself.",
    ],
  },
  {
    id: "signature-visual",
    direction: "product",
    rule: "Own one signature visual on top of the product UI, and make it one way: grain light bands, one rendered object, a horizon glow, a dawn colour field, a string-art line field, a dithered picture, or a tinted world sheet. Tie it to the product's world (rays for a launcher, blocks for an email API, terrain for a browser API). It goes in the hero and comes back once (the closing call to action or a section icon). Build it in one file with CSS, SVG, canvas or WebGL, in a text-free layer marked data-signature. Never indigo or violet, never a blurred circle behind nothing, never more than one per page.",
    numbers:
      "1 signature per page; hero plus 1 return. Canvas ≤1440×1000 at DPR ≤1.5, ≤30fps, paused off screen; reduced motion draws one frame.",
    evidence: [
      "16 of 21 AI and dev-tool homepages read live in December 2026 have one: Raycast (1200×954 WebGL bands, back behind the final CTA), Resend (a 645×548 rendered cube), Linear (horizon light behind a 1416×768 product), HextaUI (a plum-to-orange dawn field), Mintlify (a 1440×992 line-field canvas), Browserbase (a 1312×711 dithered terrain with a pointer trail), Greptile (a stippled mascot), Decagon (a full-bleed WebGL sheet).",
      "Both 2026-12-09 Kesai builds had none; the only colour was a 6px orange dot, and the user called them generic and basic.",
    ],
  },
  {
    id: "hero-variety",
    direction: "product",
    rule: "Choose the hero composition for this product instead of always a left headline over a three-panel product: centred on the signature, split with an object, the product cropping off the right edge, an inset world sheet, type-led, or a working input first.",
    evidence: [
      "Centred on a field: Raycast, HextaUI, Browserbase, Factory. Split: Resend, Vercel (three columns). Cropped product: Mintlify, Granola. Inset sheet: Decagon (12px inset), Sierra. Input first: Lovable, Decagon.",
      "Two-column headers (headline left, subhead and call to action right): CodeRabbit, ElevenLabs, Supabase.",
    ],
  },
  {
    id: "section-variety",
    direction: "product",
    rule: "Vary the sections between the hero and the end. Use at least three different section forms, not heading, grey line and panel every time: a 32–40px statement paragraph (white first clause, grey rest), a 3-up of line drawings or small rendered objects, a live figure captioned like a plate ('fig. 1 — the queue · live'), colour-block quote cards, or a tabbed product strip.",
    evidence: [
      "Linear: a 36px statement paragraph, three isometric wireframe drawings, and lime and lavender quote cards.",
      "Warp: '[ fig. 1 — the factory ] 8 × 28 · live'. Raycast: a 3D glass-objects section and a rendered keyboard. CodeRabbit: a five-step tabbed product strip.",
    ],
  },
  {
    id: "saas-real-app",
    direction: "product",
    rule: "The product picture is a real app at real density, big and staged. The full shell (sidebar, toolbar, tabs), 10–20 rows, a chart with axes, a table and a detail panel at 11–13px; at least 1000px wide at a 1440px viewport; on a backdrop (a dark page, a dark-to-grey grain panel, or a tinted plate with a long ring shadow), never white-on-white. No empty area over 15% of the window at any moment of a loop. A sparse sketch with three rows and a blank panel is the clearest AI tell on a SaaS page.",
    numbers: "≥1000px wide at 1440; 10–20 rows; 11–13px UI text; blank area ≤15%.",
    evidence: [
      "Polar: a full metering dashboard (meter list, 215,987-run chart, customer table, detail panel) layered on a black page.",
      "Midday: the whole finance app, eight dashboard tiles and an assistant, on a dark-to-grey grain panel.",
      "HextaUI: every bento tile is a working component that fills its tile.",
    ],
  },
  {
    id: "saas-motion-budget",
    direction: "product",
    rule: "Alive, not busy: 2–3 self-running animations on the whole page (about one per 4–6 sections), never two loops in one viewport. Everything else wakes on scroll or hover. Each section fades in once on opacity only; keep blur and per-word reveals for the h1 alone. Every loop pauses off screen.",
    numbers:
      "2–3 loops per page. Section reveal: opacity, 700–1000ms ease-out, rootMargin −12%, once. Hover 120–200ms, press scale(0.99).",
    evidence: [
      "Polar: 2 loops in 12 sections (a 16s light sweep on the hero frame and the live figures); every section fades in once over 1000ms.",
      "Better Auth: most of its nine bento demos only animate on hover.",
    ],
  },
  {
    id: "saas-bento-demos",
    direction: "product",
    rule: "Feature cells show the product working, not icons: each cell holds a one-line live strip (a row appearing, a number counting, a status flipping) that wakes on hover or once in view. Equal, numbered cells read calmer than a mosaic of odd sizes.",
    evidence: [
      "Better Auth: nine equal, numbered cells, each with a one-line live strip that animates on hover.",
      "HextaUI's bento runs small live component demos inside each cell.",
    ],
  },
  {
    id: "saas-kit-defaults",
    direction: "product",
    rule: "Strip kit defaults before shipping. Recolour any beam, border beam, shimmer or spotlight to neutral plus your one accent, or drop it. Never `transition-all`; name the properties. Logo rows stay static on desktop and only scroll on mobile or for long lists.",
    numbers: "Marquee 36–60s, masked edges, paused on hover and focus.",
    evidence: [
      "Magic UI's beams and border beams default to #ffaa40 → #9c40ff.",
      "Tailark keeps its logo row static on desktop and only scrolls it on mobile.",
    ],
  },
  {
    id: "saas-rhythm",
    direction: "product",
    rule: "Generous, even spacing in one container, with hero copy held to a narrow column.",
    numbers:
      "Section padding 80px mobile, 144px desktop. Container max-w-6xl or 7xl (1152–1280px). Hero copy max-w-2xl (672px).",
    evidence: [
      "Polar: 80px / 144px section padding.",
      "Launch UI and Tailark: max-w-6xl or 7xl containers, hero copy at max-w-2xl.",
    ],
  },
];

export interface MotionRecipe {
  id: string;
  name: string;
  /** When to use it. */
  use: string;
  /** Exact values to copy. */
  values: string;
  source: string;
}

/** Motion with exact values, read from the code of the sites above. */
export const MOTION_RECIPES: readonly MotionRecipe[] = [
  {
    id: "section-reveal",
    name: "Section reveal",
    use: "Every section, once.",
    values:
      "opacity 0→1 over 1000ms ease-out (700ms is fine). IntersectionObserver rootMargin '0px 0px -12% 0px', disconnect after the first hit. Reduced motion and no-JS: opacity 1, no transition.",
    source: "Polar",
  },
  {
    id: "hero-appear",
    name: "Hero appear stagger",
    use: "The first screen, on load.",
    values:
      "@keyframes appear { 0% {opacity:0; transform:translateY(1rem); filter:blur(.5rem)} 50% {filter:blur(0)} 100% {opacity:1; transform:none} }, 0.6s ease-out both. Delays: h1 0, lede 100ms, buttons 300ms, product 700ms.",
    source: "Launch UI",
  },
  {
    id: "h1-word-blur",
    name: "Per-word headline blur",
    use: "The h1 only, once. Never on section headings.",
    values:
      "Per word, stagger 0.05s; each word 0.3s from {opacity:0, y:20px, blur(12px)} to {opacity:1, y:0, blur(0)}.",
    source: "motion-primitives",
  },
  {
    id: "scroll-depth",
    name: "Scroll-depth product panels",
    use: "The hero product shot, split into 2–3 layers.",
    values:
      "On requestAnimationFrame with a passive scroll listener, set --shift = clamp(scrollY, 0, 1200)px. Back layer translate: 0 calc(var(--shift) * 0.07); front layer * -0.08. A 60%-height fade to the page colour at the bottom. Off under reduced motion.",
    source: "Polar",
  },
  {
    id: "glint-frame",
    name: "Glint frame",
    use: "One framed product shot. Counts as a loop.",
    values:
      "Wrapper padding 1px, radius 12px, background a dark grey. Child 150% wide square with conic-gradient(from -82deg, transparent 0 338deg, rgb(255 255 255 / .28) 352deg, transparent 360deg), animation 16s linear infinite to rotate 360deg. Hidden under reduced motion.",
    source: "Polar",
  },
  {
    id: "live-loop",
    name: "Live product loop",
    use: "The hero or one demo section. Counts as a loop.",
    values:
      "Enter 1000ms → type at 22ms per character → +300ms → working state 1600ms (label shimmer 1.4s linear) → result held 2200ms → fade out 500ms → next scenario. Runs only while in view. Reduced motion renders the finished state.",
    source: "Polar",
  },
  {
    id: "step-pipeline",
    name: "Step pipeline",
    use: "A process with 3–6 steps (send → sign → deliver).",
    values:
      "850ms per step, hold 2600ms, then the next dataset. New rows: appear 360ms cubic-bezier(0.2, 0.8, 0.2, 1) both. The current step shows a 12px spinner.",
    source: "Polar",
  },
  {
    id: "live-number",
    name: "Live number",
    use: "One stat or a running total.",
    values:
      "Each frame v += (goal - v) * (1 - exp(-dt / 360 * 4)), dt capped at 64ms, tabular-nums. For a one-off stat: a spring {stiffness: 100, damping: 60} once in view.",
    source: "Polar, Magic UI",
  },
  {
    id: "crossfade-tabs",
    name: "Tabs that never jump",
    use: "Code samples, product views.",
    values:
      "All panels in one grid cell (grid-area 1/1). Active opacity 1; others opacity 0, visibility hidden, inert. transition: opacity 300ms. Tab labels change colour over 120ms.",
    source: "Polar",
  },
  {
    id: "sliding-pill",
    name: "Sliding tab pill",
    use: "Segmented controls and nav.",
    values: "Shared layout background with a spring {bounce: 0.2, duration: 0.3}.",
    source: "motion-primitives",
  },
  {
    id: "border-spotlight",
    name: "Border spotlight",
    use: "One grid of cards, on hover. Recolour to neutral plus your accent.",
    values:
      "1px transparent border. background: linear-gradient(var(--bg) 0 0) padding-box, radial-gradient(200px circle at var(--x) var(--y), var(--accent), var(--border) 100%) border-box. Fades in over 300ms on hover; reset on blur.",
    source: "Magic UI (recoloured)",
  },
  {
    id: "card-hover",
    name: "Card hover",
    use: "Any clickable card.",
    values:
      "transition: box-shadow 150ms to a slightly deeper soft shadow; preview scale(1.01) over 300ms; arrow translateX(2px); press scale(0.99). All zero under reduced motion.",
    source: "cult-ui",
  },
  {
    id: "marquee",
    name: "Logo marquee",
    use: "Mobile, or long logo lists only.",
    values:
      "Two copies (the second aria-hidden and inert), translateX(0 → -50%), 40–60s linear, paused on hover and focus-within, edges masked from 85%. Removed under reduced motion.",
    source: "Tailark, motion-primitives",
  },
  {
    id: "bento-wake",
    name: "Hover-wake bento strip",
    use: "Feature cells with a small live demo.",
    values:
      "Icons: @keyframes bounce {0% {transform:none} 40% {translateY(-4px)} 70% {translateY(1px)} 100% {transform:none}} 0.4s ease-out, staggered 50ms, on hover only. Cell lifts 2px over 0.2s with a 2% foreground tint.",
    source: "Better Auth",
  },
  {
    id: "signature-loop",
    name: "Signature canvas loop",
    use: "The signature visual only. It counts as one of the page's 2–3 loops.",
    values:
      "requestAnimationFrame capped at 30fps (skip a frame when now − last < 33ms). Canvas sized to its box × min(devicePixelRatio, 1.5) and redrawn on ResizeObserver. IntersectionObserver and document.hidden stop the loop. prefers-reduced-motion draws one finished frame. Wrap it in aria-hidden, pointer-events none, data-signature.",
    source: "Raycast, Mintlify (live read)",
  },
  {
    id: "pointer-trail",
    name: "Pointer trail",
    use: "A signature that reacts to the pointer (a dithered picture or a line field). Fine pointers only.",
    values:
      "On pointermove, store the position; each frame, cells or lines within 60px move one step toward a lit state, and every lit cell decays back over 900ms (value *= 0.94 per frame). Ease follow v += (goal − v) * 0.12. Off on (hover: none) and under reduced motion.",
    source: "Browserbase (live read)",
  },
];

export interface FontPairing {
  display: string;
  text: string;
  mono?: string;
  note: string;
}

/**
 * Open-licence (Google Fonts) pairings. A brief gets three of these, picked by a hash of its
 * words, so different products start from different type rather than the same favourite.
 */
export const FONT_PAIRINGS: Readonly<Record<LandingDirection, readonly FontPairing[]>> = {
  product: [
    {
      display: "Geist",
      text: "Geist",
      mono: "Geist Mono",
      note: "weight 500 at −0.04em, muted second line",
    },
    {
      display: "Inter Tight",
      text: "Inter",
      mono: "JetBrains Mono",
      note: "weight 500–600 at −0.05em",
    },
    {
      display: "Manrope",
      text: "Manrope",
      mono: "IBM Plex Mono",
      note: "weight 600 at −0.03em, rounder and friendlier",
    },
    { display: "Onest", text: "Onest", mono: "Geist Mono", note: "weight 500 at −0.03em" },
    {
      display: "Hanken Grotesk",
      text: "Hanken Grotesk",
      mono: "Fragment Mono",
      note: "weight 500 at −0.04em",
    },
    {
      display: "Mona Sans",
      text: "Hubot Sans",
      mono: "Martian Mono",
      note: "wide display at weight 600, normal text",
    },
    {
      display: "Funnel Display",
      text: "Funnel Sans",
      mono: "Geist Mono",
      note: "display at weight 500, no tracking change",
    },
    {
      display: "Schibsted Grotesk",
      text: "Schibsted Grotesk",
      mono: "IBM Plex Mono",
      note: "weight 600 at −0.03em",
    },
    {
      display: "Host Grotesk",
      text: "Host Grotesk",
      mono: "JetBrains Mono",
      note: "weight 500 at −0.04em",
    },
    {
      display: "Bricolage Grotesque",
      text: "Inter",
      mono: "Geist Mono",
      note: "display at weight 500 with optical size; text stays plain",
    },
    {
      display: "Newsreader",
      text: "Inter",
      mono: "JetBrains Mono",
      note: "display serif at weight 400, 80–112px, −0.01em",
    },
    {
      display: "Azeret Mono",
      text: "Hanken Grotesk",
      mono: "Azeret Mono",
      note: "mono display 72–88px at weight 400, uppercase mono nav",
    },
    {
      display: "Anybody",
      text: "Inter",
      mono: "IBM Plex Mono",
      note: "heavy wide display, width 115, weight 750, 88–112px",
    },
  ],
  brand: [
    {
      display: "Young Serif",
      text: "Atkinson Hyperlegible Next",
      note: "sturdy serif, very readable text",
    },
    { display: "Newsreader", text: "Hanken Grotesk", note: "editorial serif at display size" },
    { display: "Gloock", text: "Figtree", note: "high-contrast display serif" },
    {
      display: "Bricolage Grotesque",
      text: "Literata",
      note: "characterful grotesque over a bookish text face",
    },
    {
      display: "Sofia Sans Extra Condensed",
      text: "Source Sans 3",
      note: "poster and packaging feel",
    },
    { display: "Big Shoulders Display", text: "Karla", note: "signage and industrial feel" },
    { display: "Caprasimo", text: "Onest", note: "warm, rounded display for food and hospitality" },
    { display: "Unbounded", text: "Public Sans", note: "wide, confident display" },
    { display: "Epilogue", text: "Lora", note: "modern display over a calm serif text" },
    {
      display: "Archivo",
      text: "Newsreader",
      note: "Archivo's width axis for display, serif for reading",
    },
  ],
};

/** Fonts builds keep landing on, per direction. */
export const OVERUSED_FONTS_BY_DIRECTION: Readonly<Record<LandingDirection, readonly string[]>> = {
  product: [
    "Familjen Grotesk",
    "Space Grotesk",
    "DM Sans",
    "Fraunces",
    "Instrument Serif",
    "Besley",
    "Libre Franklin",
  ],
  brand: [
    "Familjen Grotesk",
    "Inter",
    "Geist",
    "Space Grotesk",
    "DM Sans",
    "Fraunces",
    "Instrument Serif",
    "Besley",
    "Libre Franklin",
  ],
};

const BRAND_WORDS = [
  "coffee",
  "tea",
  "bakery",
  "cafe",
  "café",
  "restaurant",
  "food",
  "wine",
  "beer",
  "brewery",
  "roaster",
  "beans",
  "shop",
  "store",
  "boutique",
  "fashion",
  "clothing",
  "apparel",
  "jewellery",
  "jewelry",
  "beauty",
  "skincare",
  "cosmetics",
  "furniture",
  "candle",
  "flowers",
  "florist",
  "hotel",
  "travel",
  "holiday",
  "festival",
  "event",
  "museum",
  "gallery",
  "band",
  "artist",
  "studio",
  "magazine",
  "podcast",
  "subscription box",
  "pet",
  "garden",
  "bike shop",
  "gym",
  "yoga",
  "salon",
  "barber",
  "wedding",
  "charity",
  "school",
  "church",
  "community",
  "local",
];
const PRODUCT_WORDS = [
  "app",
  "saas",
  "software",
  "platform",
  "api",
  "sdk",
  "tool",
  "dashboard",
  "developer",
  "developers",
  "open-source",
  "open source",
  "self-host",
  "crm",
  "analytics",
  "automation",
  "ai",
  "agent",
  "workflow",
  "invoic",
  "billing",
  "booking",
  "scheduling",
  "manage",
  "integration",
  "database",
  "cloud",
];

/** Product or brand, from the brief's words. Software wins ties: most briefs are for software. */
export function inferLandingDirection(brief: string | undefined): LandingDirection {
  if (!brief) return "product";
  const t = ` ${brief.toLowerCase()} `;
  const hits = (list: string[]) =>
    list.filter((w) =>
      new RegExp(`[^a-z]${w.replace(/[-\s]/g, "[-\\s]?")}${w.length <= 3 ? "[^a-z]" : ""}`).test(t),
    ).length;
  return hits(BRAND_WORDS) > hits(PRODUCT_WORDS) ? "brand" : "product";
}

function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Three pairings for this brief: stable for the same brief, different across briefs. */
export function pickFontPairings(
  brief: string | undefined,
  direction: LandingDirection,
  count = 3,
): FontPairing[] {
  const pool = FONT_PAIRINGS[direction];
  const seed = (brief ?? "").toLowerCase().replace(/\s+/g, " ").trim();
  return [...pool]
    .map((p, i) => ({ p, k: hash(`${seed}:${i}:${p.display}`) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, count)
    .map(({ p }) => p);
}

export function craftFor(direction: LandingDirection): CraftRule[] {
  return LANDING_CRAFT.filter((r) => r.direction === "both" || r.direction === direction);
}

// ---------------------------------------------------------------------------------------------
// The product look: a signature visual, a hero composition, a palette and a type voice.
// Source: a December 2026 live read of 21 AI and developer-tool homepages (one headless load each at
// 1440×900; values from computed styles and canvas sizes). Study only: none of these is open
// source, so the recipes rebuild the mechanism with new values, never the asset.

/** Homepages behind the signature, hero, palette and type options (live render, study only). */
export const LOOK_SITES: readonly string[] = [
  "Linear",
  "Raycast",
  "Resend",
  "Lovable",
  "Granola",
  "Attio",
  "Clerk",
  "Mintlify",
  "Browserbase",
  "ElevenLabs",
  "Warp",
  "Factory",
  "Sierra",
  "Decagon",
  "CodeRabbit",
  "Greptile",
  "Supabase",
  "Vercel",
  "Cursor",
  "HextaUI",
  "Magic UI",
];

export type Ground = "dark" | "light";

export interface SignatureVisual {
  id: string;
  name: string;
  /** What it looks like, in one line. */
  what: string;
  /** Exact values for a single HTML file (CSS, SVG, canvas or WebGL). */
  recipe: string;
  /** How it moves or reacts, and what it does under reduced motion. */
  motion: string;
  /** Where it goes: the hero, and the one place it comes back. */
  place: string;
  /** How to make it this product's own rather than the reference's. */
  own: string;
  grounds: readonly Ground[];
  /** Hero compositions it suits (HERO_COMPOSITIONS ids). */
  heroes: readonly string[];
  evidence: string[];
}

/**
 * One signature per page, made one way, tied to the product's world. Wrap it in a text-free layer
 * marked `data-signature` (aria-hidden, pointer-events none unless it reacts to the pointer) so
 * check_design reads its glow and blur as the declared signature, not decoration. Never indigo or
 * violet: that is the stock AI look and still fails.
 */
export const SIGNATURE_VISUALS: readonly SignatureVisual[] = [
  {
    id: "light-bands",
    name: "Grain light bands",
    what: "5–7 diagonal bands of one saturated hue on a near-black page, their edges dissolving into grain, behind a centred headline.",
    recipe:
      "WebGL fragment shader on a canvas about 1200×950 (DPR ≤1.5) behind the hero. uv = gl_FragCoord.xy / res; d = dot(uv - .5, vec2(cos(a), sin(a))) with a = −0.70 rad (−40°); band = fract(d * 6.0 − t * 0.015); body = smoothstep(0.0, 0.35, band) * smoothstep(1.0, 0.55, band); fade = smoothstep(0.75, 0.15, length(uv − vec2(.5, .45))); n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); colour = mix(bg, accent, step(n, body * fade)). bg #07080A; accent one saturated hue, e.g. oklch(0.64 0.23 22) red, oklch(0.75 0.17 65) amber or oklch(0.78 0.16 160) mint. Headline on top: 72–96px, weight 600, white, centred, no text shadow. A 2D-canvas fallback: draw the bands once with the same maths per pixel into ImageData, then drift the canvas with CSS.",
    motion:
      "t advances 1 unit per second, so a band crosses in about 60s; render at 30fps and stop when off screen (IntersectionObserver). Reduced motion: draw one frame.",
    place:
      "Hero, full width behind the headline; returns behind the closing call to action at 60% height.",
    own: "Name the bands after the product (rays of a launcher, lanes of traffic, streams of tickets) and take the hue from the brand, not red by default.",
    grounds: ["dark"],
    heroes: ["centred-field", "type-led"],
    evidence: [
      "Raycast: a 1200×954 WebGL canvas of red diagonal bands that dissolve into grain on #07080A, with a 64px weight-600 centred headline; the same bands come back behind the final download CTA.",
    ],
  },
  {
    id: "rendered-object",
    name: "One rendered object",
    what: "A single dark 3D object that stands for the product (a cube of blocks, a stack of cards, a key, a sphere), lit from one side, next to or above the headline.",
    recipe:
      "CSS 3D, no library: a stage with perspective 1400px; the object a preserve-3d group at rotateX(−24deg) rotateY(36deg), 320–420px across. A 3×3×3 block is 27 cubies of 104px, 6 faces each at translateZ(52px); face background linear-gradient(145deg, #2A2A2A, #0B0B0B), inset 0 0 0 1px rgb(255 255 255 / .07), radius 6px; give one face in three a material: repeating-radial-gradient(circle at 50% 50%, rgb(255 255 255 / .10) 0 1px, transparent 1px 4px) (mesh) or a 1px-line texture. Key light: a radial-gradient(60% 50% at 30% 0%, rgb(255 255 255 / .10), transparent 70%) on the stage and a white 1px top highlight on the lit faces. A floor shadow: an ellipse 70% wide, blur 40px, rgb(0 0 0 / .6). Sphere variant: a 360px circle, radial-gradient(circle at 34% 30%, #FFE1C4 0%, accent 38%, oklch(0.25 0.08 40) 78%), an SVG feTurbulence (baseFrequency .9, numOctaves 2) grain layer at opacity .35 with mix-blend-mode overlay.",
    motion:
      "Rotate 360deg on Y over 60s linear, or follow the pointer by ±8deg with a 600ms ease; one cubie row turns 90deg every 6s (600ms cubic-bezier(0.65, 0, 0.35, 1)). Reduced motion: static at the resting angle.",
    place:
      "Hero, the right 5–6 columns beside the copy; returns small (120–170px) as the icon of 2–3 feature sections.",
    own: "The object is the product's noun: blocks for an email or data API, a card stack for billing, a key for auth, a sphere of sound for voice.",
    grounds: ["dark", "light"],
    heroes: ["split-object", "type-led"],
    evidence: [
      "Resend: a 645×548 canvas holding one dark rendered cube beside a 96px serif headline, with 170px object videos reused as section icons further down.",
      "ElevenLabs: grainy shader orbs as the product's voices. Vercel: its triangle as a lit object in the middle of a 3-column hero.",
    ],
  },
  {
    id: "horizon-glow",
    name: "Horizon glow",
    what: "A dark page where a cool light rises from below the product, like a horizon, plus one 1px rim of light on the product frame.",
    recipe:
      "A layer 1416×768 behind the product frame (inset −12px), data-signature: background radial-gradient(52.5% 57.5% at 50% 100%, rgb(8 9 10 / 0) 0%, rgb(8 9 10 / .5) 100%), linear-gradient(#08090A 10%, #D0D6E0 100%); mask-image linear-gradient(transparent, #000 30%, #000 70%, transparent). On the page above it, one 400×400 radial-gradient(50% 50%, rgb(255 255 255 / .04), transparent 90%) spot at the headline. The frame's top edge: a 1px line, linear-gradient(90deg, transparent, rgb(255 255 255 / .45) 50%, transparent). Page #08090A, text #F7F8F8. For a tinted horizon, swap #D0D6E0 for the accent at 80% lightness (never indigo or violet).",
    motion:
      "The horizon rises once on load: translateY(40px) → 0 and opacity 0 → 1 over 1200ms cubic-bezier(0.23, 1, 0.32, 1), 400ms after the product. Reduced motion: shown at rest.",
    place: "Hero, under the product; returns once as the ground of the closing call to action.",
    own: "Pick the horizon colour from the product's data or brand; the rim sits on the product, so the light is about the product.",
    grounds: ["dark"],
    heroes: ["left-stack", "centred-field"],
    evidence: [
      "Linear: radial-gradient(52.53% 57.5% at 50% 100%, rgba(8,9,10,0), rgba(8,9,10,.5)) over linear-gradient(rgb(8,9,10) 10%, rgb(208,214,224) 100%) on a 1416×768 layer behind the product, plus 400px white spots at 4% alpha.",
    ],
  },
  {
    id: "dawn-field",
    name: "Dawn colour field",
    what: "The top of the page is a deep tinted dusk that breaks into one bright warm band and fades into a light page, with the product sitting on the bright band.",
    recipe:
      "A 1440×900 layer behind nav and hero, data-signature: radial-gradient(200% 105% at 50% −6%, #120A10 0%, #2A0D1E 24%, #4D1D33 40%, #B0433F 50%, #F2703A 60%, #FF9466 66%, #FFB394 72%, #FFCDB8 78%, #FFE4D8 84%, #FFF4EF 92%, #FFFFFF 100%); mask-image linear-gradient(#000 0 64%, rgb(0 0 0 / .58) 82%, transparent 100%). Page below is white; headline white 56px weight 600 on the dark top, the product card (radius 24px, 16px warm-white padding ring) straddles the bright band. Re-hue by rotating every stop's hue together: dusk teal → lime, dusk green → gold. Optional sheen on the product: linear-gradient(110deg, transparent 40%, rgb(255 255 255 / .45) 50%, transparent 60%) sweeping once.",
    motion: "None needed; the sheen sweeps once over 1400ms on load. Reduced motion: no sheen.",
    place:
      "Hero; returns at the end as the bright band behind the closing call to action, 240px tall.",
    own: "The dusk-to-light story is the product's promise (late nights to shipped); pick the band hue from the brand.",
    grounds: ["light"],
    heroes: ["centred-field", "input-first"],
    evidence: [
      "HextaUI: radial-gradient(201.67% 105.6% at 50% -6.34%) from plum lab(5 10 −8) through wine and orange lab(64 55 68) to white, under a black-to-transparent mask from 64%, with the product card on the bright band.",
      "Lovable: a blue-to-pink-to-red field in an inset sheet behind its prompt box on a warm-white page.",
    ],
  },
  {
    id: "line-field",
    name: "String-art line field",
    what: "80–140 hairlines forming one twisting ribbon across the hero, drawn on a canvas behind the product, with a soft accent glow under the product window.",
    recipe:
      "Canvas 1440×990 behind the hero (pointer-events none, data-signature). For i in 0..N−1 (N = 110): one path across x = 0..W in 24px steps, y = cy + A·sin(x·0.0042 + phase + i·0.028)·(i/N − 0.5)·2 + i·0.9, A = 160px, cy = 0.62H; lineWidth 1, strokeStyle accent at alpha 0.18 + 0.45·(i/N). Under the product window: a layer the window's size, linear-gradient(106deg, c1 / .5, c2 / .5 35%, c3 / .5 65%, c2 / .5), filter blur(24px), inset 12px. Use 2–3 neighbouring hues (e.g. #44AEFF, #18E299, #BAFF24), not opposite ones.",
    motion: "phase += 0.12 rad per second at 30fps while in view. Reduced motion: one frame.",
    place:
      "Hero (from the headline down through the product); returns as a thin band (180px) under the closing call to action.",
    own: "Let the lines mean something: requests, threads, signals, waveforms of the product's own data.",
    grounds: ["light", "dark"],
    heroes: ["product-bleed", "left-stack"],
    evidence: [
      "Mintlify: a 1440×992 canvas of fine green-to-lime lines across the hero, and linear-gradient(106deg, rgba(68,174,255,.5), rgba(24,226,153,.5) 35%, rgba(186,255,36,.5) 65%) at blur(24px) under its 1027×555 product window.",
    ],
  },
  {
    id: "dither-terrain",
    name: "Dithered picture",
    what: "A picture from the product's world (a landscape, a map, a mascot, a heightfield of its data) rendered as an ordered-dither pixel grid in 2–4 flat colours, which reacts to the pointer.",
    recipe:
      "Canvas 2D, about 1312×711, data-signature. Value field v(x, y): fbm noise of 4 octaves (or the luminance of one licensed photo drawn to an offscreen canvas). Cell 5px with a 1px gap; Bayer 4×4 threshold t = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(cx%4) + (cy%4)·4] / 16; pick a palette step by floor(v·steps + t). Palette: sky #C9D8EE, ink #111111, accent #FF4F00, highlight #F2C14E (re-pick to the brand). For a mascot: stipple instead, a dot where luminance < random() with 2px dots, ink on a #E9E9E9 page, plus a 3px accent rim (drop-shadow(0 0 0 accent) via a dilated copy).",
    motion:
      "Pointer trail: cells within 60px of the pointer flip to the next palette step and decay back over 900ms. The field itself is still. Reduced motion: no trail.",
    place:
      "Hero, the lower 55% under a centred headline; returns as a 120px strip above the footer.",
    own: "The picture is the product's terrain (the web for a browser API, a codebase for a reviewer, a map for logistics).",
    grounds: ["light"],
    heroes: ["centred-field", "split-object"],
    evidence: [
      "Browserbase: a 1312×711 dithered mountain range in orange, black and yellow on a pale-blue dot sky, with a heroEtchTrail canvas that follows the pointer.",
      "Greptile: a 792×792 stippled halftone lizard with a green rim beside a 96px weight-700 headline. Warp: a live 8×28 dot matrix captioned '[ fig. 1 — the factory ] 8 × 28 · live'.",
    ],
  },
  {
    id: "tinted-sheet",
    name: "Tinted world sheet",
    what: "The whole first screen is one inset sheet in a single tinted world (a duotone photo, a line-screen gradient, or a scene), with one live product element on it.",
    recipe:
      "A section inset 12px from the viewport, radius 16–24px, min-height 88vh, data-signature on its background layer. Duotone photo: <img> with filter grayscale(1) contrast(1.15) inside a wrapper whose background is the accent; img mix-blend-mode multiply, plus a ::after in a 92%-lightness tint with mix-blend-mode screen. Or the line screen: radial-gradient(90% 80% at 50% 100%, tint-95 0%, tint-85 45%, tint-70 100%) under repeating-linear-gradient(90deg, rgb(255 255 255 / .78) 0 1px, transparent 1px 8px), masked by radial-gradient(70% 106% at 50% 0%, #fff 32%, transparent 64%). The nav sits on the sheet; the headline goes bottom-left or left-centre; one live product element (a chat bubble with a real message, an email field, a call card) floats on it with a 20px backdrop blur. Photos: Unsplash or Pexels, credited in an HTML comment.",
    motion:
      "The product element types or arrives once (live-loop values); a photo may Ken-Burns 1.00 → 1.04 over 20s. Reduced motion: both static.",
    place:
      "Hero; returns once as a 320px sheet behind the closing call to action, with plain white sections between.",
    own: "The world is the customer's (a clinic, a store, a road), not a stock office; pick a tint from the brand, not periwinkle by default.",
    grounds: ["light"],
    heroes: ["full-bleed-sheet", "input-first"],
    evidence: [
      "Decagon: a full-bleed WebGL scene in a 1416×792 sheet inset 12px, with the headline and an email field on it. Sierra: a 1440×700 photo video with a glass call card. Attio: radial-gradient(90% 80% at 50% 100%, #E6ECFF, #BCCBFF 45%, #86A0EE) under a white 1px-in-8px line screen.",
    ],
  },
];

export interface HeroComposition {
  id: string;
  name: string;
  layout: string;
  evidence: string;
}

/** First-screen layouts. The plan picks one from the signature's list per brief. */
export const HERO_COMPOSITIONS: readonly HeroComposition[] = [
  {
    id: "left-stack",
    name: "Left stack over the product",
    layout:
      "Headline and muted second line left-aligned in 7 columns, subhead, two buttons; the product full container width below, running past the fold.",
    evidence: "Linear (64px weight 510 over a 1416px product), Supabase, CodeRabbit.",
  },
  {
    id: "centred-field",
    name: "Centred on the signature",
    layout:
      "Headline (72–96px) and one-line subhead centred on the signature field, one or two buttons; the product starts at 75–90% of the first screen, on or just under the field.",
    evidence: "Raycast, HextaUI, Browserbase, Factory, Attio, Lovable.",
  },
  {
    id: "split-object",
    name: "Split with an object",
    layout:
      "Copy in the left 5–6 columns, vertically centred; the signature object in the right 6 columns at 400–640px; the product is the first thing after the fold, at full width.",
    evidence:
      "Resend (copy left, cube right), Vercel (headline, object, list in three columns), Greptile.",
  },
  {
    id: "product-bleed",
    name: "Product cropping off the edge",
    layout:
      "Copy in the left 4–5 columns; the product window starts at column 6 and runs off the right edge of the viewport (cropped 15–25%), with the signature behind it.",
    evidence: "Mintlify (window cropped at the right edge over its line field), Granola.",
  },
  {
    id: "full-bleed-sheet",
    name: "Inset world sheet",
    layout:
      "The first screen is one inset sheet (12px from the viewport, radius 16–24px) holding nav, a bottom-left headline and one live product element; the full product follows on white.",
    evidence: "Decagon, Sierra, Lovable.",
  },
  {
    id: "type-led",
    name: "Type-led",
    layout:
      "An 80–112px headline in a display voice fills the first screen's left 8 columns; the signature sits low or to the right; the product starts at the fold edge.",
    evidence:
      "Resend (96px serif, weight 400), Granola (86px serif), Greptile (96px weight 700), Warp (54px mono).",
  },
  {
    id: "input-first",
    name: "Input first",
    layout:
      "Centred headline, then a real, working input as the hero (a prompt, a repo URL, an email, a ticket to paste) with a primary action inside it; the product's answer appears under it.",
    evidence: "Lovable (prompt box on its colour field), Decagon (email field), Attio.",
  },
];

export interface ProductPalette {
  id: string;
  name: string;
  ground: Ground;
  values: string;
  evidence: string;
}

/** Colour for product pages: neutrals plus one accent used big once (in the signature) and small elsewhere. */
export const PRODUCT_PALETTES: readonly ProductPalette[] = [
  {
    id: "graphite",
    name: "Graphite plus one accent",
    ground: "dark",
    values:
      "hsl(0 0% 3.5%), 6.5%, 9.5%, 13%, text 96% and 46%; the accent fills the signature and appears on 1–3 small elements elsewhere.",
    evidence: "Linear #08090A, Polar, CodeRabbit.",
  },
  {
    id: "saturated-on-black",
    name: "One saturated hue on black",
    ground: "dark",
    values:
      "Page #07080A, surfaces #111214 and #1A1B1E, text #FFFFFF and #9C9C9D; one saturated hue (oklch 0.62–0.78, chroma 0.16–0.24) covers 25–40% of the first screen through the signature, then only on the primary button and one chart line.",
    evidence: "Raycast: red bands cover about 40% of the first screen and almost nothing else.",
  },
  {
    id: "warm-paper",
    name: "Warm paper",
    ground: "light",
    values:
      "Page #F7F7F4 (or oklch(0.985 0.003 85)), surface #EFEEE9, ink #26251E, muted #6F6E66, hairline rgb(38 37 30 / .1); dark buttons in ink; the accent lives only in the signature.",
    evidence: "Cursor #F7F7F4, Lovable oklch(0.985 0.003 85), Granola.",
  },
  {
    id: "loud-highlight",
    name: "Light with one loud highlight",
    ground: "light",
    values:
      "Page #FFFFFF or #E9E9E9, ink #141414; one loud accent (#FF4F00, a lime #D8F24E or a mint #3BE8A8) used as a solid block behind 3–5 headline words (padding 0 .12em, box-decoration-break clone), the primary button and one announcement bar. Nothing else coloured.",
    evidence:
      "Browserbase: #FF4F00 blocks behind its headline lines. Greptile: a mint bar and buttons on #E9E9E9. Warp: a lime CTA.",
  },
  {
    id: "tinted-world",
    name: "One tinted world, then white",
    ground: "light",
    values:
      "The hero sheet is one tint in 3 steps (95%, 85%, 70% lightness of the brand hue, e.g. sage, apricot, sky), the rest of the page white #FFFFFF with ink #111; the same hue at 40% lightness is the only accent below the fold.",
    evidence: "Decagon, Attio, Sierra (green #0A6B3B buttons on white after a tinted photo hero).",
  },
  {
    id: "colour-break",
    name: "Dark with colour-block breaks",
    ground: "dark",
    values:
      "Graphite page; one section (quotes or pricing) breaks it with 2 solid colour cards (a lime #E4F222 and a soft lavender-grey #D8D9F2 or peach #F7D2C0) in ink text; nowhere else.",
    evidence: "Linear: lime and lavender testimonial cards are the only colour on a #08090A page.",
  },
];

export interface TypeVoice {
  id: string;
  name: string;
  values: string;
  fonts: string;
  evidence: string;
}

/** Headline voices for product pages. Calm sans is one option, not the default. */
export const TYPE_VOICES: readonly TypeVoice[] = [
  {
    id: "calm-sans",
    name: "Calm sans",
    values:
      '72–80px, weight 500–600 at −0.03 to −0.05em, line-height 1.0–1.05, a muted second line. Smaller (56–64px) only when the product leads the first screen: declare it with `specs.typeVoice: { id: "calm-sans", reason }` or check_design fails hero-scale.',
    fonts: "Geist, Inter Tight, Onest, Host Grotesk",
    evidence: "Linear 64px/510/−0.022em, Attio 64px/600, Raycast 64px/600.",
  },
  {
    id: "display-serif",
    name: "Display serif at weight 400",
    values:
      "80–112px, weight 400, tracking −0.01em, line-height 1.0; a sans for everything else (15–16px). Two lines, no muted second line.",
    fonts: "Newsreader (display optical size), Libre Caslon Display, Gloock, Young Serif",
    evidence:
      "Resend Domaine 96px/400, Granola Quadrant 86px/400, Mintlify Arizona Flare 50px/400.",
  },
  {
    id: "heavy-grotesk",
    name: "Heavy wide grotesk",
    values: "88–112px, weight 700–800, tracking −0.025em, line-height 0.95, 2–3 short lines.",
    fonts: "Anybody (width 110–125), Unbounded, Archivo (width 112), Mona Sans Expanded",
    evidence: "Greptile Anybody 96px/700/−2.4px.",
  },
  {
    id: "mono-display",
    name: "Mono display",
    values:
      "72–88px, weight 400, tracking −0.02em, line-height 1.05; mono also for nav and buttons in uppercase 12–13px; body in a plain sans.",
    fonts: "Azeret Mono, JetBrains Mono, Geist Mono, IBM Plex Mono",
    evidence: "Warp Azeret Mono 54px/400 with uppercase mono nav; Factory mono subheads.",
  },
  {
    id: "uppercase-grotesk",
    name: "Uppercase grotesk",
    values: "72–96px, weight 500, uppercase, tracking −0.04em, line-height 1.0; a mono subhead.",
    fonts: "Geist, Inter Tight, Schibsted Grotesk",
    evidence: "Factory Geist 60px/500 uppercase at −2.4px with a mono subhead.",
  },
  {
    id: "light-large",
    name: "Light and large",
    values:
      "72–96px, weight 300, tracking −0.02em, line-height 1.05, in a two-column hero header (headline left, subhead and buttons right).",
    fonts: "Hanken Grotesk, Figtree, Manrope",
    evidence: "ElevenLabs Waldenburg 44px/300 in a two-column header; Vercel Geist 64px/400.",
  },
];

// ---------------------------------------------------------------------------------------------
// Page structures and visual moments. Source: the same 21 homepages, mapped section by section
// from full-page captures (sequence, the visual each section carries and its size, full-bleed and
// ground changes, sticky parts). Every strong page there has a real visual in almost every section,
// brings its signature back 3–5 times in a new form each time, and breaks its rhythm at least once
// with a full-bleed moment and once with a change of ground.

export interface VisualMoment {
  id: string;
  name: string;
  /** What it looks like, in one line. */
  what: string;
  /** Exact values for a single HTML file (SVG, CSS, canvas). */
  recipe: string;
  /** How it moves, and what it shows under reduced motion. */
  motion: string;
  evidence: string;
}

/** Buildable visuals beyond product panels, each doable in one HTML file. */
export const VISUAL_MOMENTS: readonly VisualMoment[] = [
  {
    id: "flow-diagram",
    name: "Animated flow diagram",
    what: "The product's pipeline as 5–7 nodes joined by dashed paths that carry moving dots: what comes in, what the product does, what goes out.",
    recipe:
      "Inline SVG, viewBox 0 0 1100 420, at full container width. Nodes: rect 168×56, rx 12, fill the surface colour, 1px stroke at 12% ink; a 16px icon and a 13px label naming real things (Zendesk ticket, Docs index, Refund API). Paths: cubic Béziers between node edges, stroke 1.5px at 30% ink, stroke-dasharray 4 6. One 6px accent dot per path, a circle with offset-path set to the same path string.",
    motion:
      "Dashes: stroke-dashoffset 0 → −40 over 1.2s linear, infinite. Dots: offset-distance 0% → 100% over 2.4s ease-in-out, staggered 300ms per path. A node gets a 2px accent ring for 400ms as a dot arrives. Pause off screen. Reduced motion: dashes still, dots parked at the end of their paths, the last node ringed.",
    evidence:
      "Browserbase: a hub-and-spoke architecture diagram. Attio: a workflow of nodes and connectors. Greptile: graph steps. Warp: a stacked-layer diagram.",
  },
  {
    id: "integrations-orbit",
    name: "Integrations orbit",
    what: "The product's mark in the centre with 12–18 tool marks on 3 slow concentric rings.",
    recipe:
      "A square stage 640×640. Rings: 3 circles of radius 140, 230 and 310px, 1px dashed at 10% ink. Centre: the product mark in an 88px tile, radius 22px, ring shadow. Around it, 12–18 tiles of 44px with 12px radius, each holding a simple SVG mark you draw yourself (a letterform or shape in the tool's colour, not a copied logo), laid out at even angles per ring. On phones, use two rings and 8 marks.",
    motion:
      "Rings rotate at 60s, 90s and 120s per turn, alternating direction. Each mark counter-rotates so it stays upright. Hover on a mark pauses its ring and shows a 12px label. Pause off screen. Reduced motion: static.",
    evidence:
      "Attio: 'Your whole stack, connected' icon row. Granola: integration tiles. Clerk: an integrations grid of marks in cells. Lovable: an integration-icon grid on its colour field.",
  },
  {
    id: "dot-globe",
    name: "Dot map with live pings",
    what: "A world map of small dots, with pings at the cities where the product is working right now.",
    recipe:
      "A canvas of 1100×520, or SVG. An equirectangular grid at a 9px pitch, with a 3px dot wherever a coarse land mask says land: a 120×60 bitmask string, or a test against 8–12 simple continent polygons. Dots in ink at 18%. 8–12 pings at real cities (from lat/long), each a 4px accent dot plus an expanding ring. A 2-line caption card beside the busiest one (e.g. 'Lisbon · refund issued · 2s ago'). Optional orthographic globe: project the same grid with x = cos(lat)·sin(lon − λ), and draw only the front face.",
    motion:
      "Each ping's ring grows from r 4 to r 22px while opacity goes .7 → 0 over 2s, staggered 250ms, then picks a new city. The globe variant turns λ at 6°/s. Pause off screen. Reduced motion: pings shown at rest, no rings.",
    evidence:
      "Lovable: a dot map with payment pins in its bento. Supabase: a dotted big number. Decagon: deploy-everywhere channels.",
  },
  {
    id: "chart-art",
    name: "Chart as art",
    what: "A big real number over 120–240 thin bars, or one heavy line, drawn as the section's picture rather than as a dashboard widget.",
    recipe:
      "SVG at full container width, 360px tall. 160 bars, 3px wide with 3px gaps, heights following the product's real curve (exponential growth, a daily rhythm, a falling error rate). Fill each bar with a vertical gradient from the accent to transparent, or step the hue along the run. No axes; one 11px mono caption under it ('tickets resolved per day · 2026'). Above it, 2–3 numbers at 64–96px weight 500, each with a 13px label.",
    motion:
      "Once in view, the bars grow from height 0 with a 4ms stagger, each over 600ms cubic-bezier(0.23, 1, 0.32, 1). The numbers count up over 1200ms. Reduced motion: final state.",
    evidence:
      "Lovable: an exponential field of thin gradient bars under '1 Million+'. Mintlify: a line chart drawn as art over 3 big numbers. Attio: numbers on a sweeping curve. Greptile: a mountain of wave lines.",
  },
  {
    id: "before-after",
    name: "Before/after slider",
    what: "Two states of the same frame, such as the raw input and the product's output, split by a draggable handle.",
    recipe:
      "A frame 1000×560 at radius 16px. Two panes stacked with absolute positioning: the before state (a messy ticket, an unreviewed diff, raw notes) and the after state, built as real UI in the same layout. The top pane has clip-path: inset(0 0 0 var(--x)). The handle is a 2px line with a 40px round knob showing ‹ › glyphs. Put an <input type=range> over the frame for keyboard and screen readers (aria-label 'Compare before and after'). Label each side with a 11px mono tag: BEFORE / AFTER.",
    motion:
      "Pointer drag sets --x, and arrow keys step 5%. In view, it nudges once 50% → 62% → 50% over 1600ms so people see it moves. Reduced motion: no nudge.",
    evidence:
      "Resend: code beside its rendered email. Cursor: a product window on alternating art crops. CodeRabbit: a diff explained.",
  },
  {
    id: "comparison-visual",
    name: "Comparison as a visual",
    what: "A comparison table where every cell is a micro-visual (a time bar, a cost bar, a glyph), with the product's column lifted.",
    recipe:
      "A grid of 4–6 rows × 3 columns: this product, the manual way, a generic tool. Rows are real measures (time to resolve, cost per ticket, coverage). Each cell holds an 8px bar scaled to the value with the number in 13px tabular figures beside it, or a 16px glyph. The product's column sits on the surface colour with a 1px accent ring, lifted with translateY(−8px), radius 16px. Row hairlines at 8% ink.",
    motion:
      "Once in view, rows reveal with an 80ms stagger and the bars grow from 0 over 700ms. Reduced motion: final state.",
    evidence:
      "Warp: cost per PR from $80 to $30 as a scatter plate. Decagon: ROI metric blocks. Linear: the statement-and-proof rhythm.",
  },
  {
    id: "code-preview",
    name: "Code plus preview split",
    what: "Real code on one side and what it produces on the other, linked so that a change in one shows in the other.",
    recipe:
      "A 50/50 split in one frame, radius 16px. Left: 18–24 lines of the product's real API or config in 13px mono, line-height 1.6, with at most 4 token colours and line numbers at 35% ink. Above it, a tab row of 4–8 languages or frameworks, each a 14px SVG mark. Right: the rendered result as real UI (the email, the reply, the review comment, the widget). One line is highlighted with an accent left border.",
    motion:
      "Every 4s, the highlighted value in the code retypes at 40ms per character and the preview crossfades to match (180ms). Tabs crossfade the code. Pause off screen. Reduced motion: static, tabs still work.",
    evidence:
      "Resend: 'Develop emails using React', code left and the rendered email right. Supabase: framework icons over code. ElevenLabs: API lists beside code. Warp: a YAML factory definition.",
  },
  {
    id: "stacked-cards",
    name: "Stacked cards on scroll",
    what: "3–5 large product states that stack as you scroll, each one settling on top of the last.",
    recipe:
      "A list of 3–5 cards, each 1152×560 at radius 24px, holding one product state with a 13px mono index (01–05) and a 2-line caption. Each card is position: sticky with top: calc(96px + i·24px). The section's height is the cards plus 40vh. Behind each card's UI is a different ground, such as a photo crop, the signature at another scale, or a tint.",
    motion:
      "As card i+1 arrives, card i scales to 1 − 0.04·(n − i) and dims to opacity .6. Use animation-timeline: view() with an IntersectionObserver plus scroll fallback, and transform and opacity only. Reduced motion: cards stack as plain blocks with no scaling.",
    evidence:
      "Granola: before/during/after note cards on photos with a sticky index. Decagon: a Build/Optimize/Scale timeline with an object at each step. Attio: a sticky index beside stacked product panels.",
  },
  {
    id: "terminal-theatre",
    name: "Terminal theatre",
    what: "A scripted terminal session that types, streams and finishes, with a product card sliding in beside it to show the result.",
    recipe:
      "A window of 760×420 at radius 12px: a #0B0B0C ground with three 10px dots in the title bar. 13px mono at line-height 1.55. The script has 6–10 lines: one command, a spinner, log lines with real timings and paths, and a final summary line in the accent ('✓ 3 issues found · 41s'). Beside it at 360px, the product card the run produced, such as a PR comment, a resolved ticket or a deploy. On phones, the card goes under the window.",
    motion:
      "The command types at 28ms per character. Log lines appear at 120–400ms intervals, with a 10-frame braille spinner at 80ms. The card slides in with translateX(24px) → 0 and opacity over 400ms after the summary. It plays once per view and shows a replay button at the end. Reduced motion: the finished transcript and card.",
    evidence:
      "Factory: an agent session as the hero. Warp: computer-use runs. Clerk: command-chip rows. Resend: MCP chat beside an emails table.",
  },
  {
    id: "story-card",
    name: "Customer story card",
    what: "One customer told big: their world in a photo, the product shot of what they did, and two numbers. Other customers sit beside it as collapsed cards.",
    recipe:
      "A card of 1152×520 at radius 24px. The left 55% is a photo of the customer's world from Unsplash or Pexels, credited in an HTML comment, or a duotone of it in the customer's colour. The right 45% holds the product shot of what they did (a real panel) and 2 metrics at 48–64px with 13px labels, plus a 'Read the story' link. Beside it go 3–4 collapsed cards, each 88px wide and as tall as the open card (min-height 520px), with the customer's mark and a rotated 13px name; clicking one expands it. Every card keeps an explicit min-width and its content in flow, so a full-page capture never shows a 2px strip. Customers are fictional but specific.",
    motion:
      "Expanding animates width (88px ↔ 1152px minus the collapsed cards; never flex-grow from a zero basis) over 500ms cubic-bezier(0.65, 0, 0.35, 1). The photo drifts with scale 1.00 → 1.03 over 12s while in view. Reduced motion: no drift, an instant swap.",
    evidence:
      "Lovable: an ElevenLabs story card with a photo and metric strip beside collapsed cards. Mintlify: an orange Anthropic card. Supabase: a Lovable card. Warp and Attio: photo story cards.",
  },
];

export type SectionRhythm = "bleed" | "ground" | "sticky";

export interface StructureSection {
  name: string;
  /** What the section shows, in the product's terms. */
  shows: string;
  /** The visual it carries and roughly how much of the section it fills. */
  visual: string;
  /**
   * 2–3 interchangeable VISUAL_MOMENTS ids for this slot, the usual one first. The look picks one
   * per page, rotating away from recent builds, so two pages on the same structure still differ.
   */
  moments?: readonly string[];
  /** How the signature comes back here, transformed (a crop, a colour, a detail, a scale). */
  signature?: string;
  /** full-bleed, a change of ground (dark/light or colour), or sticky/scroll-driven. */
  rhythm?: readonly SectionRhythm[];
}

export interface PageStructure {
  id: string;
  name: string;
  /** The storyline in one line. */
  idea: string;
  sections: readonly StructureSection[];
  evidence: string[];
}

/**
 * The caliber gate: what check_design fails on a landing page, and what the plan asks for. Calibrated
 * on the approved and rejected Kesai builds (tools/design/eval/runs) at 1440×900. Exceptions don't
 * apply to these checks: the builder fixes the page until they pass.
 */
export const CALIBER = {
  /** Hero h1 at 1440 (scaled down below 1440 wide), unless the type voice is calm-sans with a reason. */
  heroMinPx: 72,
  /**
   * The first screen must show the signature visibly (a colour change of 12%+ from its ground) on 7%+ of its area,
   * outside text and product, and its strongest tenth must change the ground by 15%+. Calibrated on the 2026-12-09
   * eval: a faint horizon glow (6%, p90 0.1) failed the user's eye; dither, string-art and tinted sheets (8–35%, p90 0.2–0.3) passed it.
   */
  signatureTint: 0.12,
  signatureCover: 0.07,
  signatureP90: 0.15,
  /** Times the signature comes back below the hero, each visible (10%+ of its own box changed 12%+). */
  signatureRecur: 2,
  /** First screen at 1440×900: real visual (product, picture, object, visible signature) on 35%+, and under 60% blank. */
  firstScreenVisual: 0.35,
  firstScreenBlank: 0.6,
  /** Sections below the hero: the plan asks for 40%; the gate fails under 30% of the content box. */
  sectionVisualAim: 0.4,
  sectionVisual: 0.3,
  /** An empty band inside a section: rows under 10% filled for 240px+ and 40%+ of its content height. */
  emptyBandPx: 240,
  emptyBandShare: 0.4,
  /** A card, figure or mock under 40px wide or tall beside a 160px+ sibling. */
  collapsedPx: 40,
  /** Running text: a block over 60 words, or a section over 150 words (FAQ and legal aside). */
  wallWords: 60,
  sectionWords: 150,
} as const;

/** check_design ids of the caliber checks (landing pages only; exceptions are ignored). */
/**
 * Caliber checks a quiet landing (the user asked for minimal, editorial or type-led) keeps as
 * warnings instead of failures: the visual quantity rules. Hero scale, section integrity and walls
 * of text stay hard, and so does an h1 on the first screen.
 */
export const QUIET_RELAXED_CHECKS = [
  "signature-presence",
  "first-screen",
  "visual-density",
  "rhythm",
] as const;

/** The plan note for a quiet landing (start_build `landingStyle: "quiet"`). */
export const QUIET_LANDING_NOTE =
  'The user asked for a **quiet** page (minimal, editorial or type-led), so the visual quantity rules relax: the signature, a visual in every section, the full-bleed band and a visual-heavy first screen become optional. Quality does not relax: the headline at display scale, one strong first-screen idea (the product, a big type moment or one image), no empty or collapsed sections, no walls of text, generous and deliberate spacing. Pass `landingStyle: "quiet"` to check_design so it grades the page this way. Only use this when the user asked for it.';

export const CALIBER_CHECKS = [
  "hero-scale",
  "signature-presence",
  "first-screen",
  "visual-density",
  "section-integrity",
  "wall-of-text",
  "rhythm",
] as const;

/** One rule for every product page, whatever the structure. */
export const VISUAL_DENSITY_RULE =
  "Every section below the hero carries a real visual covering at least 40% of its area: product UI, a diagram, the signature, an illustration, a big number with a chart, or code. Mark drawn product UI and diagrams with data-mock. Never a heading plus text, or a heading plus one small card. The logo strip right under the hero counts as part of the first screen. check_design's visual-density fails a section under 30% of its content box, counting only visuals whose contents actually paint (an empty figure or a collapsed card counts as nothing).";

const HERO_SECTION: StructureSection = {
  name: "Hero",
  shows: "The look's hero composition and the product, then a strip of 5–6 customer marks.",
  visual: "The signature at full strength plus the real product (70%+ of the first screen).",
};

/**
 * Storylines for product pages, each from named sites. Each brings the signature back at least 3
 * times below the hero, transformed every time, and has at least one full-bleed section and one
 * change of ground.
 */
export const PAGE_STRUCTURES: readonly PageStructure[] = [
  {
    id: "chapters",
    name: "Numbered chapters",
    idea: "The product told as 3 numbered chapters (1.0, 2.0, 3.0), each a big product visual, between a statement and a colour break.",
    sections: [
      HERO_SECTION,
      {
        name: "Statement + drawings",
        shows:
          "What the product is, as a 32–40px statement (ink first clause, muted rest), over the three nouns it works with.",
        visual:
          "A 3-up of isometric line drawings, 1px strokes, of those nouns (a ticket, a docs page, an action) (45%).",
      },
      {
        name: "Chapter 1.0",
        shows:
          "The first job the product does. A split header (mono '1.0' and a 2-line title on the left, 2 lines of copy on the right), then the visual, then 3–4 sub-features with mono indices (1.1–1.4).",
        visual:
          "A full-container product composite: two overlapping windows fading into the ground at the bottom edge (60%).",
        signature:
          "A crop: a 30% crop of the signature behind the composite, masked to fade at all edges.",
      },
      {
        name: "Chapter 2.0",
        shows: "How it works underneath, with the same split header.",
        visual:
          "The section's moment at full container width, showing the product's pipeline (60%).",
        moments: ["flow-diagram", "code-preview", "before-after"],
      },
      {
        name: "Chapter 3.0",
        shows: "The product acting on its own, with the same split header.",
        visual: "The section's moment, with the product card it produces beside it (60%).",
        moments: ["terminal-theatre", "stacked-cards", "before-after"],
      },
      {
        name: "Colour-block quotes",
        shows: "Two customers, each with a real number from their account.",
        visual:
          "Two solid colour cards (the accent lightened to 85% and a second soft tint) in ink text, each with a portrait and a 48px number (70%).",
        signature:
          "A different colour: the signature redrawn in ink at 12% opacity inside the larger card.",
        rhythm: ["ground"],
      },
      {
        name: "Closer",
        shows: "The hero promise again and the primary action.",
        visual: "The signature across the full width at 60% of the hero's height (70%).",
        signature: "A different scale: full-bleed again, at 60% height, behind the closing line.",
        rhythm: ["bleed"],
      },
    ],
    evidence: [
      "Linear: 4 numbered chapters (1.0–4.0), each a split header over a full-width product composite, then lime and lavender quote cards as the only colour.",
      "CodeRabbit: 5 mono-numbered chapters (01–05), each with large media. Resend: every chapter opens on its rendered object.",
    ],
  },
  {
    id: "sticky-story",
    name: "Sticky scroll story",
    idea: "One workflow told step by step: a sticky index on the left while product states stack on the right, then a dark act that shows what runs underneath.",
    sections: [
      HERO_SECTION,
      {
        name: "Statement + reach",
        shows:
          "What the product is and what it works across (the tools it reads from and acts in, or where it runs), as a 32–40px statement.",
        visual: "The section's moment beside the statement (50%).",
        moments: ["integrations-orbit", "dot-globe", "before-after"],
      },
      {
        name: "The story",
        shows:
          "4 steps of one real case (e.g. a ticket arrives, the agent reads, acts, closes). A sticky left index of 4 rows (mono 01–04, the active row in ink and the rest muted) and a right column of 4 product states, each 520–640px tall. The index follows the panel that crosses 40% of the viewport.",
        visual: "The real product in 4 states (70%).",
        signature:
          "A detail: the active index row carries a 24px tile cropped from the signature as its marker.",
        rhythm: ["sticky"],
      },
      {
        name: "Under the hood",
        shows: "What happens on every run, from inputs through checks to actions.",
        visual: "The section's moment at full container width on the inverse ground (65%).",
        moments: ["flow-diagram", "code-preview", "terminal-theatre"],
        signature:
          "A different colour: the signature recoloured for the inverse ground at 20% opacity behind the diagram.",
        rhythm: ["ground", "bleed"],
      },
      {
        name: "Numbers",
        shows: "What it adds up to, in 2–3 real numbers.",
        visual: "The section's moment under the numbers (60%).",
        moments: ["chart-art", "comparison-visual", "dot-globe"],
      },
      {
        name: "Customer story",
        shows: "One customer's case in their own world.",
        visual: "The section's moment, built around one named customer (75%).",
        moments: ["story-card", "before-after", "stacked-cards"],
      },
      {
        name: "Closer",
        shows: "The promise and the action.",
        visual: "The signature at reduced height behind the closing line (60%).",
        signature: "A different scale: a 320px band of the signature, cropped from its centre.",
      },
    ],
    evidence: [
      "Attio: a sticky index ('Build pipeline', 'Speed to lead', …) beside stacked product panels, then a dark act of line drawings and integrations, then numbers on a curve and a photo story card.",
      "Granola: a before/during/after sticky index beside note cards on photos. Decagon: a dark inset sheet with a Build/Optimize/Scale timeline. Browserbase: API tabs beside the product.",
    ],
  },
  {
    id: "feature-wall",
    name: "Feature wall",
    idea: "A dense wall of working product tiles between big product moments, with the signature showing up inside tiles, behind windows and at the end.",
    sections: [
      HERO_SECTION,
      {
        name: "Product on a desktop",
        shows: "The product in the place it lives (a desktop, an inbox, an IDE), at full size.",
        visual:
          "A product window at 1000px+ on a wallpaper, with the menu bar or tabs of its host (75%).",
        signature: "A crop: a 2× crop of the signature as the wallpaper under the window.",
      },
      {
        name: "Feature wall",
        shows:
          "6–9 things the product does, each tile a working fragment with a 1-line caption: a hotkey row, a live list, a mini chart, a reply being typed.",
        visual:
          "A bento of 6–9 tiles in 3 sizes, every tile 60%+ product fragment. The largest tile is the section's moment (70%).",
        moments: ["terminal-theatre", "code-preview", "chart-art"],
        signature:
          "A different colour: one tile's ground is the signature recoloured to the page's neutral ramp, with a product fragment on it.",
      },
      {
        name: "Carousel",
        shows:
          "What people build or plug in: 8–12 cards (integrations, templates, use cases) in a horizontal scroll-snap row that runs off the right edge.",
        visual:
          "Colourful cards, each mostly picture: product output or the integration's world (70%).",
        rhythm: ["bleed"],
      },
      {
        name: "For builders",
        shows: "The API or extension story on a guide-line grid.",
        visual: "The section's moment on page-edge guide lines with corner ticks (60%).",
        moments: ["integrations-orbit", "code-preview", "flow-diagram"],
        rhythm: ["ground"],
      },
      {
        name: "Closer",
        shows: "The action, then the footer.",
        visual:
          "A rendered object of the product's input device or surface (a keyboard, an inbox, a PR) at full width, with the CTA (70%).",
        signature: "A different scale: the signature as a 200px band above the footer.",
      },
    ],
    evidence: [
      "Raycast: red bands in the hero, then cropped into a snippets tile, behind a floating window and behind the video row, then again above the footer, with a scroll-snap extension carousel and a full-width rendered keyboard.",
      "Clerk: a 3×4 bento of UI tiles on a notched dark band. Supabase: a 7-tile product bento.",
    ],
  },
  {
    id: "dev-first",
    name: "Dev-first, code and visual alternating",
    idea: "For products developers wire up: every chapter opens on the signature as a small emblem, and code alternates with what the code produces.",
    sections: [
      HERO_SECTION,
      {
        name: "Quickstart",
        shows:
          "Get it running: a row of 8–12 language or framework marks as tabs, then the real install and first call.",
        visual: "A 20-line code block with a copy button under the tabs (55%).",
        signature:
          "A different scale: the signature redrawn as a 96px emblem above the heading, like a chapter icon.",
      },
      {
        name: "Code to result",
        shows: "The core API producing its result.",
        visual: "The section's moment, code on one side (65%).",
        moments: ["code-preview", "before-after"],
        signature: "A different colour: the 96px emblem again, in a second material or hue.",
      },
      {
        name: "Agents and MCP",
        shows: "The product driven by an agent or the CLI.",
        visual: "The section's moment beside the table it changes (60%).",
        moments: ["terminal-theatre", "flow-diagram"],
      },
      {
        name: "Observability",
        shows: "What you see once it runs: logs, rates and a real chart.",
        visual: "A dashboard at full container width on the inverse ground (65%).",
        signature:
          "A detail: one element of the signature (a band, a stroke, a cell) used as the chart's fill texture.",
        rhythm: ["ground"],
      },
      {
        name: "Why not the old way",
        shows: "This product against the manual way and a generic tool.",
        visual: "The section's moment, this product against the old way (60%).",
        moments: ["comparison-visual", "chart-art", "before-after"],
      },
      {
        name: "Closer",
        shows: "The promise and two actions (start, read the docs).",
        visual: "The signature full-bleed behind the closing line (70%).",
        signature: "A different scale: the full signature, full-bleed, at 70% hero height.",
        rhythm: ["bleed"],
      },
    ],
    evidence: [
      "Resend: a rendered-object icon opens each chapter (integrate, editor, React, control) over code, code plus preview, and a dashboard.",
      "Supabase: framework marks over code. Warp: a YAML definition and chart plates. ElevenLabs: endpoint lists beside code.",
    ],
  },
  {
    id: "customer-led",
    name: "Customer-story led",
    idea: "The page argues through customers: their world, what the product did for them and their numbers, with how-it-works as a dark inset act.",
    sections: [
      HERO_SECTION,
      {
        name: "Logo wall",
        shows: "Breadth: 12–18 customer marks in a 3×6 grid of hairline cells, each a simple SVG.",
        visual: "The wall itself (80%).",
      },
      {
        name: "Lead story",
        shows: "One customer told big.",
        visual: "The section's moment for one customer (75%).",
        moments: ["story-card", "before-after"],
        signature:
          "A different colour: the signature as the card's ground, tinted to the customer's colour.",
      },
      {
        name: "How it works",
        shows:
          "Build, test and scale as 3 steps on a vertical timeline, each step a product state.",
        visual: "The section's moment inside a dark inset sheet (inset 12px, radius 24px) (70%).",
        moments: ["stacked-cards", "flow-diagram", "terminal-theatre"],
        signature:
          "A detail: the timeline's progress line drawn as a single strand of the signature.",
        rhythm: ["ground", "sticky"],
      },
      {
        name: "Everywhere",
        shows:
          "The channels or regions it runs in (Chat, Email, Voice in 48px type) beside where it is working now.",
        visual: "The section's moment beside the channel names (60%).",
        moments: ["dot-globe", "integrations-orbit"],
      },
      {
        name: "Results",
        shows: "4–5 customers' headline numbers.",
        visual:
          "A row of colour-block metric cards in each customer's colour, each with a 56px number and a mark, scrolling off the right edge (80%).",
        rhythm: ["bleed"],
      },
      {
        name: "Closer",
        shows: "The promise in an inset sheet, with the action.",
        visual: "A 320px inset sheet of the signature (70%).",
        signature: "A different scale: the hero's signature as a 320px inset sheet.",
      },
    ],
    evidence: [
      "Decagon: a tinted photo sheet, a logo grid, customer quotes, a dark inset Build/Optimize/Scale timeline, colour-block ROI cards in customer colours, and a dark inset CTA.",
      "Sierra: a photo hero, a 6×6 logo wall and results quotes. Mintlify and Lovable: big customer-story cards with photos and metrics.",
    ],
  },
  {
    id: "input-gallery",
    name: "Input and gallery",
    idea: "The visitor tries it in the hero; the page then shows what it produces as a gallery, proves it with numbers drawn as art, and ends on the same input.",
    sections: [
      {
        ...HERO_SECTION,
        shows:
          "The look's hero composition with a real, working input (a prompt, a ticket to paste, a repo URL) whose answer appears under it.",
      },
      {
        name: "Gallery",
        shows:
          "8–12 real outputs (resolved tickets, reviews, notes, sites), mixed phone and desktop sizes.",
        visual: "A two-row marquee running off both edges (70%).",
        rhythm: ["bleed"],
      },
      {
        name: "Platform bento",
        shows: "What's included: integrations, global reach, 3 guarantees.",
        visual:
          "A bento: a large card holding the section's moment, a second visual card and 3 small fragment tiles (70%).",
        moments: ["integrations-orbit", "dot-globe", "code-preview"],
        signature:
          "A different colour: the signature as the large card's ground, shifted 30° in hue.",
      },
      {
        name: "Proof",
        shows: "One customer in production.",
        visual: "The section's moment for one named customer (75%).",
        moments: ["story-card", "comparison-visual"],
      },
      {
        name: "Numbers",
        shows: "Scale in 3 big numbers.",
        visual: "The section's moment in the signature's colours (70%).",
        moments: ["chart-art", "dot-globe", "comparison-visual"],
        signature: "A detail: the bars carry the signature's gradient, one bar per day.",
      },
      {
        name: "Closer",
        shows: "The same input again, on the inverse ground.",
        visual: "The signature as a glow under the input (60%).",
        signature:
          "A different scale: the signature compressed to a 240px glow band under the input.",
        rhythm: ["ground"],
      },
    ],
    evidence: [
      "Lovable: a prompt on the colour field, a gallery bleeding both edges, a bento with an integration grid on the field and a dot map, a photo story card, '1 Million+' over thin gradient bars, then the field and prompt again on black.",
      "Magic UI: a showcase carousel. HextaUI: the dawn field returns on an orange closing card.",
    ],
  },
  {
    id: "figure-plates",
    name: "Figure plates",
    idea: "A lab notebook: page-edge guide lines with corner ticks throughout, each section a numbered figure plate captioned like '[ fig. 2 ] the queue · live'.",
    sections: [
      HERO_SECTION,
      {
        name: "Fig. 1, live",
        shows: "The product's live state as a figure: today's volume, queue or coverage.",
        visual: "The section's moment in a captioned plate (65%).",
        moments: ["chart-art", "dot-globe", "terminal-theatre"],
        signature:
          "A detail: the plate's caption bar holds a 1-row strip cropped from the signature.",
      },
      {
        name: "Fig. 2, configured in code",
        shows: "How a team defines the product's behaviour.",
        visual: "The section's moment in a plate, with 6–8 caption cells under it (65%).",
        moments: ["code-preview", "terminal-theatre"],
      },
      {
        name: "Fig. 3, the layers",
        shows: "The stack it runs on, from the model up to your data.",
        visual:
          "The section's moment drawn in 4 steps of the accent ramp, one step per layer (60%).",
        moments: ["flow-diagram", "stacked-cards"],
        signature:
          "A different colour: the top layer filled with the signature in the accent ramp.",
        rhythm: ["ground"],
      },
      {
        name: "Fig. 4, the difference",
        shows: "One real piece of work with and without the product.",
        visual: "The section's moment in a plate (70%).",
        moments: ["before-after", "comparison-visual"],
      },
      {
        name: "Field notes",
        shows: "Two customers in production.",
        visual: "The section's moment, photo first (70%).",
        moments: ["story-card", "chart-art"],
      },
      {
        name: "Closer",
        shows: "The action, captioned as the last figure.",
        visual:
          "The signature as a full-bleed 160px strip with a fig. caption, over the CTA (60%).",
        signature: "A crop: a 160px-tall full-width strip cut from the signature's busiest band.",
        rhythm: ["bleed"],
      },
    ],
    evidence: [
      "Warp: '[fig. 1] the factory' live dot matrix, a YAML plate, chart plates, a layer diagram in 4 blues, customer photo stories, guide lines throughout.",
      "Greptile: guide lines, a slate act of graph steps and a wave-line plate. Factory: mono subheads and a grid of dark image cards.",
    ],
  },
  {
    id: "art-windows",
    name: "Product on art",
    idea: "Every section is a product window set on a different crop of one artwork (the signature), alternating sides, with one full-bleed colour band in the middle.",
    sections: [
      HERO_SECTION,
      {
        name: "Row 1",
        shows: "The first job, with copy on the left and the window on the right.",
        visual: "A product window on a crop of the signature (70%).",
        signature: "A crop: the signature's top-left 40%, scaled to fill the frame.",
      },
      {
        name: "Row 2",
        shows: "The second job, with the sides swapped.",
        visual: "A product window on a second crop (70%).",
        signature: "A different colour: a lower crop with the hue rotated 40°.",
      },
      {
        name: "Colour band",
        shows: "One big statement and the product's result.",
        visual: "The section's moment on a full-bleed accent band (65%).",
        moments: ["before-after", "chart-art", "comparison-visual"],
        rhythm: ["bleed", "ground"],
      },
      {
        name: "Row 3",
        shows: "The third job: how it fits the tools the team uses.",
        visual: "The section's moment, each product state on its own crop (70%).",
        moments: ["stacked-cards", "integrations-orbit", "flow-diagram"],
        signature: "A detail: a 3× zoom on one small area of the signature behind each card.",
      },
      {
        name: "Voices",
        shows: "6 customer quotes, each with the product fragment it praises.",
        visual: "A quote grid where each card is half a product fragment (55%).",
      },
      {
        name: "Closer",
        shows: "The promise and the action.",
        visual: "The product card sitting on the whole signature again (70%).",
        signature: "A different scale: the full, uncropped signature behind the closing card.",
      },
    ],
    evidence: [
      "Cursor: every product window sits on a different crop of one landscape painting, in 4 alternating rows.",
      "Granola: product windows set into landscape photos, with lime and charcoal full-bleed bands between. Mintlify: line art recoloured per card.",
    ],
  },
];

export interface ProductLook {
  signature: SignatureVisual;
  /** A second signature to consider if the first doesn't fit the product's world. */
  alternate: SignatureVisual;
  hero: HeroComposition;
  palette: ProductPalette;
  type: TypeVoice;
  /** The page's storyline: its sections in order, where the signature returns, where the rhythm breaks. */
  structure: PageStructure;
  /** The visual moment picked for each structure section that has a slot, keyed by section name. */
  moments: Record<string, string>;
}

/** The ids of one look Kesai handed out, keyed by its normalised brief. Small enough to store. */
export interface LookRecord {
  /** lookKey(brief): a hash of the normalised brief, never the brief itself. */
  key: string;
  signature: string;
  alternate: string;
  hero: string;
  palette: string;
  type: string;
  structure: string;
  moments: Record<string, string>;
}

/**
 * Where recent looks live (a JSON file locally, a DB row or memory on a server). Newest first.
 * Inject one in tests; see memoryRecentLooks.
 */
export interface RecentLooksStore {
  load(): Promise<readonly LookRecord[]>;
  save(records: readonly LookRecord[]): Promise<void>;
}

/** How many looks to remember: enough that every pool rotates fully before repeating. */
export const RECENT_LOOKS_LIMIT = 12;

/** FNV-1a with a murmur3 finaliser, so briefs that differ in a few words still spread evenly. */
function mixedHash(text: string): number {
  let h = hash(text);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

function normaliseBrief(brief: string | undefined): string {
  return (brief ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** A stable key for a brief: case and spacing don't matter, and the brief text is not kept. */
export function lookKey(brief: string | undefined): string {
  const seed = normaliseBrief(brief);
  return `${mixedHash(`key:${seed}`).toString(16)}${mixedHash(`key2:${seed}`).toString(16)}`;
}

/**
 * How long ago each id was used in this dimension: 0 for the latest look, 1 for the one before,
 * and so on. Ids not in the window are absent, which ranks them freshest.
 */
function ages(recent: readonly LookRecord[], pick: (r: LookRecord) => readonly string[]) {
  const m = new Map<string, number>();
  recent.forEach((r, i) => {
    for (const id of pick(r)) if (!m.has(id)) m.set(id, i);
  });
  return m;
}

const age = (m: Map<string, number>, id: string) => m.get(id) ?? Number.POSITIVE_INFINITY;

/**
 * The least recently used option, with the brief's hash breaking ties. With no history this is a
 * plain hash pick, so a brief on its own still gets a stable, well-spread look.
 */
function leastRecent<T extends { id: string }>(
  pool: readonly T[],
  used: Map<string, number>,
  seed: string,
  dim: string,
  extra?: (item: T) => number,
): T {
  let best: T | undefined;
  let bestKey: [number, number, number] = [-1, -1, -1];
  for (const item of pool) {
    const key: [number, number, number] = [
      age(used, item.id),
      extra ? extra(item) : 0,
      mixedHash(`${dim}:${seed}:${item.id}`),
    ];
    if (
      !best ||
      key[0] > bestKey[0] ||
      (key[0] === bestKey[0] &&
        (key[1] > bestKey[1] || (key[1] === bestKey[1] && key[2] > bestKey[2])))
    ) {
      best = item;
      bestKey = key;
    }
  }
  if (!best) throw new Error(`empty pool: ${dim}`);
  return best;
}

function byId<T extends { id: string }>(pool: readonly T[], id: string): T | undefined {
  return pool.find((x) => x.id === id);
}

/** Rebuild a look from its stored ids; null when an id no longer exists. */
export function lookFromRecord(r: LookRecord): ProductLook | null {
  const signature = byId(SIGNATURE_VISUALS, r.signature);
  const alternate = byId(SIGNATURE_VISUALS, r.alternate);
  const hero = byId(HERO_COMPOSITIONS, r.hero);
  const palette = byId(PRODUCT_PALETTES, r.palette);
  const type = byId(TYPE_VOICES, r.type);
  const structure = byId(PAGE_STRUCTURES, r.structure);
  if (!signature || !alternate || !hero || !palette || !type || !structure) return null;
  const moments: Record<string, string> = {};
  for (const sec of structure.sections) {
    if (!sec.moments?.length) continue;
    const id = r.moments[sec.name];
    const first = sec.moments[0] as string;
    moments[sec.name] = id && sec.moments.includes(id) ? id : first;
  }
  return { signature, alternate, hero, palette, type, structure, moments };
}

export function lookRecord(brief: string | undefined, look: ProductLook): LookRecord {
  return {
    key: lookKey(brief),
    signature: look.signature.id,
    alternate: look.alternate.id,
    hero: look.hero.id,
    palette: look.palette.id,
    type: look.type.id,
    structure: look.structure.id,
    moments: look.moments,
  };
}

/**
 * The look for a product brief. Every dimension (signature, hero, palette, type, structure and the
 * visual moment in each structure slot) takes its least recently used option given `recent`
 * (newest first), with the brief's hash only breaking ties, so consecutive builds differ on every
 * dimension the pools allow. Pure: pass the history in, record the result yourself (or use
 * assignProductLook).
 */
export function pickProductLook(
  brief: string | undefined,
  recent: readonly LookRecord[] = [],
): ProductLook {
  const seed = normaliseBrief(brief);
  const usedSig = ages(recent, (r) => [r.signature]);
  const usedHero = ages(recent, (r) => [r.hero]);
  const usedPalette = ages(recent, (r) => [r.palette]);
  const freshest = <T extends { id: string }>(pool: readonly T[], used: Map<string, number>) =>
    Math.max(...pool.map((x) => age(used, x.id)));
  const heroesFor = (s: SignatureVisual) =>
    HERO_COMPOSITIONS.filter((h) => s.heroes.includes(h.id));
  const palettesFor = (s: SignatureVisual) =>
    PRODUCT_PALETTES.filter((p) => s.grounds.includes(p.ground));
  // Among equally fresh signatures, prefer one whose heroes and palettes are fresh too, so the
  // look moves on every dimension, not just the signature.
  const signature = leastRecent(SIGNATURE_VISUALS, usedSig, seed, "signature", (s) =>
    Math.min(freshest(heroesFor(s), usedHero), freshest(palettesFor(s), usedPalette)),
  );
  const hero = leastRecent(heroesFor(signature), usedHero, seed, "hero");
  const palette = leastRecent(palettesFor(signature), usedPalette, seed, "palette");
  const type = leastRecent(
    TYPE_VOICES,
    ages(recent, (r) => [r.type]),
    seed,
    "type",
  );
  const alternate = leastRecent(
    SIGNATURE_VISUALS.filter((s) => s.id !== signature.id),
    usedSig,
    seed,
    "alternate",
  );
  const structure = leastRecent(
    PAGE_STRUCTURES,
    ages(recent, (r) => [r.structure]),
    seed,
    "structure",
  );
  const usedMoments = ages(recent, (r) => Object.values(r.moments));
  const moments: Record<string, string> = {};
  const onPage = new Set<string>();
  for (const sec of structure.sections) {
    if (!sec.moments?.length) continue;
    const options = sec.moments.filter((id) => !onPage.has(id)).map((id) => ({ id }));
    const pick = options.length
      ? leastRecent(options, usedMoments, seed, `moment:${sec.name}`).id
      : (sec.moments[0] as string);
    moments[sec.name] = pick;
    onPage.add(pick);
  }
  return { signature, alternate, hero, palette, type, structure, moments };
}

/**
 * Pick, remember and return the look for a brief. The same brief within the remembered window gets
 * the same look back (so retries are stable); a new brief rotates away from the recent ones. A
 * store that fails to load or save never blocks the plan: it falls back to a plain pick.
 */
export async function assignProductLook(
  brief: string | undefined,
  store: RecentLooksStore,
  limit = RECENT_LOOKS_LIMIT,
): Promise<ProductLook> {
  let recent: readonly LookRecord[] = [];
  try {
    recent = await store.load();
  } catch {
    recent = [];
  }
  const key = lookKey(brief);
  const known = recent.find((r) => r.key === key);
  const again = known ? lookFromRecord(known) : null;
  if (again) return again;
  const look = pickProductLook(brief, recent);
  const next = [lookRecord(brief, look), ...recent.filter((r) => r.key !== key)].slice(0, limit);
  try {
    await store.save(next);
  } catch {
    // Rotation is best effort; the plan still goes out.
  }
  return look;
}

/** An in-memory store: per process, for tests and as the server fallback. */
export function memoryRecentLooks(initial: readonly LookRecord[] = []): RecentLooksStore {
  let records = [...initial];
  return {
    async load() {
      return records;
    },
    async save(next) {
      records = [...next];
    },
  };
}

/** Parse stored records, dropping anything malformed (a hand-edited or old file). */
export function parseLookRecords(raw: unknown): LookRecord[] {
  const list = Array.isArray(raw) ? raw : (raw as { looks?: unknown } | null)?.looks;
  if (!Array.isArray(list)) return [];
  const str = (v: unknown) => typeof v === "string" && v.length > 0 && v.length < 80;
  return list.filter(
    (r): r is LookRecord =>
      !!r &&
      typeof r === "object" &&
      ["key", "signature", "alternate", "hero", "palette", "type", "structure"].every((k) =>
        str((r as Record<string, unknown>)[k]),
      ) &&
      !!(r as { moments?: unknown }).moments &&
      typeof (r as { moments?: unknown }).moments === "object",
  );
}

// ---------------------------------------------------------------------------------------------
// Lead sections against the look. A curated hero often carries its own backdrop (HextaUI's is a
// dawn gradient), and builders copy it along with the layout, which overrides or duplicates the
// assigned signature. Section records have no colour tags, so read the backdrop from their words.

/** Words that show a section brings a backdrop of the same kind as each signature. */
const SIGNATURE_TELLS: Readonly<Record<string, RegExp>> = {
  "light-bands": /\b(light )?bands?\b|\bbeams?\b|\bshader\b|\bwebgl\b|light rays?/,
  "rendered-object": /\b3d\b|three\.js|\bcube\b|\bsphere\b|\borbs?\b|rendered object/,
  "horizon-glow": /\bhorizon\b|\bglow\b|\bspotlight\b/,
  "dawn-field":
    /gradient[^.]{0,120}\b(orange|sunset|dawn|dusk|plum|magenta|pink|peach|coral|wine|warm)\b|\b(orange|sunset|dawn|dusk|plum|magenta|pink|peach|coral|wine|warm)\b[^.]{0,120}gradient/,
  "line-field":
    /\bhairlines? (field|ribbon)|\bribbon\b|string[- ]art|\bwave ?lines\b|\bline field\b/,
  "dither-terrain": /\bdither|\bhalftone\b|\bstipple|\bpixel (grid|field)|\bdot matrix\b|\bascii\b/,
  "tinted-sheet":
    /\bduotone\b|\bphoto (background|sheet|hero)|\bvideo background\b|\binset sheet\b/,
};

export interface SectionLike {
  name: string;
  technique: string;
  specs: Record<string, string>;
}

/** Signature ids whose kind of backdrop this section brings with it (from its own words). */
export function sectionSignatures(s: SectionLike): string[] {
  const text = `${s.name} ${s.technique} ${s.specs.colour ?? ""}`.toLowerCase();
  return Object.entries(SIGNATURE_TELLS)
    .filter(([, re]) => re.test(text))
    .map(([id]) => id);
}

/**
 * How well a lead section sits under a look: `fits` (no backdrop of its own), `clashes` (it brings
 * another signature's backdrop) or `duplicates` (it brings the assigned signature itself, so the
 * page copies the reference instead of making the signature its own).
 */
export type LeadFit = "fits" | "clashes" | "duplicates";

export function leadFit(s: SectionLike, signatureId: string): LeadFit {
  const own = sectionSignatures(s);
  if (own.includes(signatureId)) return "duplicates";
  return own.length ? "clashes" : "fits";
}

/** The rule every lead section follows, whatever it looks like. */
export const LEAD_SECTION_RULE =
  "Take the lead section's mechanism and layout (grid, spacing, rhythm, how the product is staged, how it moves), never its colours, gradient, backdrop or signature: those come from this brief's look. If the lead has a gradient, shader or photo behind it, replace that layer with this look's signature.";
