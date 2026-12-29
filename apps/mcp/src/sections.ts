// start_build, find_sections, get_section.
//
// start_build is the front door for UI work. The right path depends on what is being built, so it
// first establishes the target (one component, a landing page / marketing site, or an app screen)
// and asks the agent to ask the user when they haven't said. This server answers in stateless JSON
// mode, so it can't elicit mid-call; the question goes back to the agent to put to the user.
//
// find_sections / get_section serve curated sections of real, open-source homepages (packages/core
// sections.ts): what the section is, how it's built, why it works, measured specs, the exact source
// lines at a pinned commit, and, for some, a cleaned brand-stripped React extraction.

import {
  assignProductLook,
  CALIBER,
  CALIBER_CHECKS,
  craftFor,
  inferLandingDirection,
  LANDING_CRAFT_SITES,
  type LandingDirection,
  LEAD_SECTION_RULE,
  LOOK_SITES,
  leadFit,
  MOTION_RECIPES,
  OVERUSED_FONTS_BY_DIRECTION,
  type ProductLook,
  pickFontPairings,
  pickProductLook,
  QUIET_LANDING_NOTE,
  type RecentLooksStore,
  VISUAL_DENSITY_RULE,
  VISUAL_MOMENTS,
} from "@cc/core/landing-craft";
import {
  findSections,
  getSection,
  getSectionSource,
  OVERUSED_SECTION_SLUGS,
  resolveSectionKind,
  SECTION_KIND_LABELS,
  SECTION_KINDS,
  SECTIONS,
  type SectionKind,
  type SectionRecord,
  sectionKindCounts,
} from "@cc/core/sections";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { SiteConfig } from "./env.ts";
import { fetchInlineImages, type InlineImageBlock } from "./inline-image.ts";
import { defaultRecentLooks } from "./recent-looks.ts";

export const SECTION_TOOL_NAMES = ["start_build", "find_sections", "get_section"] as const;

export const BUILD_TARGETS = ["component", "landing-page", "app-screen"] as const;
export type BuildTarget = (typeof BUILD_TARGETS)[number];

/** Connect-time instructions: route every UI request through start_build. */
export const START_INSTRUCTIONS =
  'For any UI request, call start_build first. It routes by what is being built: `component` (one UI piece: a date picker, pricing card, command menu), `landing-page` (a marketing page or website made of sections) or `app-screen` (a dashboard, settings, table or other in-product screen). If the request names it ("landing page", "dashboard", "date picker"), start_build infers the target from the brief; if it\'s truly unclear, ask the user which one before building.';

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true } as const;

const USAGE =
  "Study the mechanism, then build it with your own brand: never ship their copy, logos, imagery, wordmarks or brand colours (see `strip`). Keep the licence credit when you reuse code.";

function fail(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

function ok(
  text: string,
  data: Record<string, unknown>,
  images: readonly InlineImageBlock[] = [],
): CallToolResult {
  return {
    content: [{ type: "text", text }, { type: "text", text: JSON.stringify(data) }, ...images],
    structuredContent: data,
  };
}

// ---------------------------------------------------------------------------------------------
// Views

export function sectionView(s: SectionRecord, siteUrl: string) {
  const base = siteUrl.replace(/\/$/, "");
  return {
    slug: s.slug,
    kind: s.kind,
    name: s.name,
    site: s.site.name,
    siteUrl: s.site.url,
    repo: `https://github.com/${s.site.repo}`,
    licence: s.site.licence,
    imageUrl: `${base}${s.image}`,
    cardUrl: `${base}${s.card}`,
    kesaiUrl: `${base}/sections/${s.slug}`,
    whyItWorks: s.whyItWorks,
    extractability: s.extractability,
    sourceReady: !!s.extracted,
  };
}

function sectionDetail(s: SectionRecord, siteUrl: string) {
  return {
    ...sectionView(s, siteUrl),
    technique: s.technique,
    specs: s.specs,
    specsNote:
      "Measured from their site. Carry over proportions, spacing and rhythm; choose your own fonts and colours for your brief.",
    files: s.files,
    deps: s.deps,
    extractabilityWhy: s.extractabilityWhy,
    strip: s.strip,
    credit: `${s.name}, adapted from ${s.site.name} (github.com/${s.site.repo} @ ${s.site.sha}), ${s.site.licence}.`,
  };
}

function sectionBullet(v: ReturnType<typeof sectionView>, i: number): string {
  return [
    `${i + 1}. **${v.name}** · ${v.site} · ${SECTION_KIND_LABELS[v.kind]} · ${v.extractability}${v.sourceReady ? " · source ready" : ""} (\`${v.slug}\`)`,
    `   ${v.whyItWorks}`,
    `   Image: ${v.imageUrl}`,
  ].join("\n");
}

// ---------------------------------------------------------------------------------------------
// start_build routes

const LANDING_ORDER: SectionKind[] = [
  "hero",
  "features",
  "bento",
  "showcase",
  "code",
  "demo",
  "testimonials",
  "stats",
  "cta",
  "footer",
];

function askText(): string {
  return [
    "Ask the user this before building anything:",
    "",
    "> Is this **a component** (one piece of UI, like a date picker, pricing card or command menu), **a landing page / website** (a page made of sections: hero, features, social proof, CTA), or **an app screen** (a dashboard, settings page, table or other screen inside a product)?",
    "",
    "Then call `start_build` again with `target` set to `component`, `landing-page` or `app-screen`, and pass what they asked for as `brief`.",
  ].join("\n");
}

function componentPlan(brief: string | undefined): string {
  return [
    "# Building a component",
    brief ? `Brief: ${brief}` : null,
    "Start from a real, measured component rather than writing one from scratch.",
    "1. `compare_components({ type })` for its type (e.g. `date-picker`, `combobox`, `data-table`). It ranks real libraries by gzip size, primitives, packages and licence. Use `search_components` for a free-text lookup if the type isn't obvious.",
    "2. Pick by the project's constraints: what's already installed (Radix, React Aria, Base UI), the licence it needs, and the bundle budget. Say why in one line.",
    "3. `get_component_source({ id })` and adapt it to the project's tokens. Keep the credit header.",
    "4. Render every state the component has (empty, loading, error, disabled, focus, long content, dark) before calling it done.",
    "Only if this component is the main piece of a screen, also run `get_design_playbook` for that screen's pattern.",
  ]
    .filter(Boolean)
    .join("\n");
}

function fontLines(brief: string | undefined, direction: LandingDirection): string {
  return pickFontPairings(brief, direction)
    .map((f) => `${f.display} + ${f.text}${f.mono ? ` (+ ${f.mono})` : ""}: ${f.note}`)
    .join("; ");
}

function lookLines(look: ProductLook): string[] {
  const { signature: sig, alternate: alt, hero, palette, type, structure } = look;
  return [
    "## The look for this brief",
    `These were picked from a December 2026 read of ${LOOK_SITES.length} AI and dev-tool homepages and vary by brief, so two products don't converge on the same page. Use them as given: the variety only works if builders don't swap, and swapped builds all drift to the same favourite. Only the alternate below is allowed, and only when the main pick cannot show this product. Every option is in this result's \`look\` field for reference, not as a menu.`,
    `- **Signature visual: ${sig.name}.** ${sig.what} Recipe: ${sig.recipe} Motion: ${sig.motion} Place: ${sig.place} Make it yours: ${sig.own} (Seen on: ${sig.evidence.join(" ")})`,
    `- If that doesn't fit this product's world, use **${alt.name}** instead: ${alt.what}`,
    `- **Hero: ${hero.name}.** ${hero.layout} (${hero.evidence})`,
    `- **Colour: ${palette.name}** (${palette.ground} ground). ${palette.values} (${palette.evidence})`,
    `- **Type voice: ${type.name}.** ${type.values} Fonts: ${type.fonts}. (${type.evidence})`,
    `- **Page structure: ${structure.name}.** ${structure.idea} (Seen on: ${structure.evidence.join(" ")}) The sections are in step 8, each with the visual moment picked for this page.`,
    "",
  ];
}

const RHYTHM_LABELS = { bleed: "full-bleed", ground: "change of ground", sticky: "sticky" };

/** Step 8 for product pages: the picked structure's sections in order, with this page's moments. */
function structureLines(look: ProductLook): string[] {
  const moments = new Map(VISUAL_MOMENTS.map((m) => [m.id, m.name]));
  return look.structure.sections.map((sec, i) => {
    const parts = [`   ${i + 1}. **${sec.name}**: ${sec.shows} Visual: ${sec.visual}`];
    const picked = look.moments[sec.name];
    if (picked) parts.push(`The section's moment: **${moments.get(picked)}** (\`${picked}\`).`);
    if (sec.signature) parts.push(`Signature returns: ${sec.signature}`);
    if (sec.rhythm?.length)
      parts.push(`Rhythm: ${sec.rhythm.map((r) => RHYTHM_LABELS[r]).join(", ")}.`);
    return parts.join(" ");
  });
}

function momentLines(): string[] {
  return [
    "## Visual moments",
    "Buildable in one HTML file. Step 8 names the one picked for each section of this page; use those, not the structure's usual ones, so pages on the same structure still differ. You can also use one in a section that would otherwise be thin, but not one already used on this page.",
    ...VISUAL_MOMENTS.map(
      (m) =>
        `- **${m.name}** (\`${m.id}\`): ${m.what} Recipe: ${m.recipe} Motion: ${m.motion} (Seen on: ${m.evidence})`,
    ),
    "",
  ];
}

/** Hero sections to lead with under this look, and the ones that would duplicate its signature. */
function leadLines(look: ProductLook, brief: string | undefined): string[] {
  const heroes = findSections({ kind: "hero", query: brief, limit: 30 });
  const fits = heroes.filter((s) => leadFit(s, look.signature.id) === "fits").slice(0, 4);
  const dupes = SECTIONS.filter(
    (s) => s.kind === "hero" && leadFit(s, look.signature.id) === "duplicates",
  ).slice(0, 4);
  return [
    fits.length
      ? `   Leads that fit this look (no backdrop of their own): ${fits.map((s) => `\`${s.slug}\``).join(", ")}.`
      : null,
    dupes.length
      ? `   Don't lead with ${dupes.map((s) => `\`${s.slug}\``).join(", ")}: they already carry a ${look.signature.name.toLowerCase()} of their own, so the page would copy the reference instead of making the signature its own.`
      : null,
    `   ${LEAD_SECTION_RULE}`,
  ].filter((l): l is string => l !== null);
}

function landingPlan(
  brief: string | undefined,
  direction: LandingDirection,
  picked?: ProductLook,
): string {
  const counts = new Map(sectionKindCounts().map((c) => [c.kind, c.count]));
  const kinds = LANDING_ORDER.filter((k) => (counts.get(k) ?? 0) > 0)
    .map((k) => `\`${k}\` (${counts.get(k)})`)
    .join(", ");
  const product = direction === "product";
  const look = picked ?? pickProductLook(brief);
  const shared = [
    "# Building a landing page",
    brief ? `Brief: ${brief}` : null,
    product
      ? 'Direction: **product** (software). The modern SaaS look: crisp neutrals, small calm type, the real product as the hero, and motion that makes the page feel alive without getting busy. If this is really a consumer or physical brand, call start_build again with `direction: "brand"`.'
      : 'Direction: **brand** (a consumer or physical product). An ownable visual world from the product\'s domain, carried through the page. If this is really software, call start_build again with `direction: "product"`.',
    "A landing page is judged in three seconds: one striking first screen, little text, a clear structure. These rules override the playbook where they differ.",
    '1. `get_design_playbook({ pattern: "landing", mode: "website" })` for the tells to avoid. Write the brief: who visits, the one thing they must believe, the one action. Ignore its app-screen advice about dense content.',
    product
      ? "2. Plan the sections from this brief's page structure (step 8), in its order. One idea per section; cut anything that repeats. Run one story with a small cast through them, with real names, times and amounts."
      : "2. Plan 5–7 sections, ordered by the visitor's next question (what is it, does it work, how, why trust it, start). One idea per section; cut anything that repeats. Run one story with a small cast through them, with real names, times and amounts.",
    `3. Choose ONE lead reference: \`find_sections({ kind: "hero", query: "<audience and product${product ? ", live product, motion" : ""}>" })\`, open the images, and pick the site whose page fits this audience. Its spacing, grid and rhythm set the whole page. Curated kinds: ${kinds}.`,
    ...(product ? leadLines(look, brief) : []),
    `4. Borrow at most ONE more mechanism from another section (\`find_sections({ kind, query })\` → \`get_section({ slug })\`)${product ? ", ideally one whose `specs.motion` you can follow exactly" : ""}. Follow each \`strip\` list.`,
  ];
  const productSteps = [
    `5. Type: use this brief's type voice (${look.type.name}: ${look.type.values}). Fonts for it: ${look.type.fonts}; other pairings picked for this brief: ${fontLines(brief, "product")}. Mono only for 10–12px uppercase labels, tabs and indices (01–09), unless the voice is mono display. Bold, centred and huge at default tracking is the generic look, and so is 48px Geist with a grey second line on every product. **Hero headline: 72–112px at 1440** (the voice's own range; check_design fails under ${CALIBER.heroMinPx}px). Only calm sans may go to 56–64px, and only when the product leads the first screen: then pass \`specs.typeVoice: { id: "calm-sans", reason: "<why>" }\` to check_design. Pass \`specs.typeVoice\` with this voice's id either way.`,
    `6. Colour: ${look.palette.name}. ${look.palette.values} Use the accent big once, in the signature, and small everywhere else. Never a purple-to-blue gradient, and never indigo or violet as the signature. Structure with 1px hairlines at 6–10% alpha; lifted cards use a ring shadow. Words: hero ≤30, each section 25–60 (never over ${CALIBER.sectionWords}), no single block over ${CALIBER.wallWords} words outside an FAQ or legal text, about 300–450 in total.`,
    `7. The first screen: ${look.hero.name}. ${look.hero.layout} A full nav (wordmark, 4–5 links, Log in, primary button). Two things make or break it. (A) **The signature visual: ${look.signature.name}**, built from the recipe above, in a text-free layer marked \`data-signature\` (aria-hidden; pointer-events none unless it reacts to the pointer) so check_design reads its glow, blur and loop as the declared signature, not slop. Build it at full strength: the recipe's own alphas and colours, no extra \`opacity\` on the layer or its parents, no mask that fades it to nothing. The gate measures it: it must change the colour of the ground by at least ${Math.round(CALIBER.signatureTint * 100)}% over at least ${Math.round(CALIBER.signatureCover * 100)}% of the first screen outside the text and the product (its strongest tenth by at least ${Math.round(CALIBER.signatureP90 * 100)}%: a faint wash fails), and at least ${CALIBER.signatureRecur} more \`data-signature\` elements below the hero must be just as visible. The first screen as a whole is the headline, a visual (product plus signature) over at least ${Math.round(CALIBER.firstScreenVisual * 100)}% of it, and never more than ${Math.round(CALIBER.firstScreenBlank * 100)}% blank ground. It must look made for this product, not a background: tie it to the product's world, one per page, then bring it back where the structure in step 8 says, transformed every time (a crop, a new colour, a detail, a new scale), never a copy. (B) The product, built like the reference does: a real app, not a sketch. That means the full shell (sidebar with 6–10 items, toolbar, tabs) and real density (10–20 rows, a chart with axes and values, a table, a detail panel) at 11–13px, with no empty area over 15% of the window at any moment of a loop, and at least 1000px wide at 1440 unless the hero is split or type-led, in which case it leads the next screen at that size. Stage it on the signature or the page ground, never white-on-white, and make it alive: depth layers that drift, or one part running as a coded loop with this product's real nouns and numbers. Then a static row of 5–6 customer logos drawn as simple SVG marks. Still banned: generic blobs (blurred circles behind nothing), purple-to-blue gradients, small cards floating on a photo. Wrap every drawn product window or phone in \`<figure>\` (or give it \`data-mock\`) so check_design judges its small UI text as an illustration, not body copy.`,
    `8. The sections: **${look.structure.name}**. ${look.structure.idea} Build these in order; don't fall back to hero, logos, statement, stepper, 4 tiles, quotes, CTA.`,
    ...structureLines(look),
    `   Visual density: ${VISUAL_DENSITY_RULE} Aim for a visual (product panel, chart, figure, \`data-mock\` window, photo or signature return) over at least ${Math.round(CALIBER.sectionVisualAim * 100)}% of every section below the hero; check_design fails one under ${Math.round(CALIBER.sectionVisual * 100)}%. The visual moments below are recipes for this.`,
    `   Section integrity: no section with an empty band of ${CALIBER.emptyBandPx}px or more. Cards get a min-height of at least 160px and, in a flex row, an explicit min-width; keep their content in flow. Never a layout that only works mid-transition, such as a card that grows from \`flex: 1 1 0\` with absolutely placed children: a full-page capture shows it as a 2px strip.`,
    "   Rhythm, checked by the gate: at least one section on a different ground (a full-bleed band in another tone or the inverse ground) and at least one full-bleed visual. A page that is hero, logos, three cards, quotes and CTA on one ground fails.",
    "   Each section shows the product doing one thing with real nouns and numbers. Feature cells hold a one-line live strip that wakes on hover or once in view. Carry one cheap recurring mark through most sections (page-edge guide lines with corner ticks, a hairline with a mono index, corner brackets). Section padding 80px on phones, 144px on desktop; container 1152–1280px; hero copy at most 672px wide. The full-bleed and ground-change sections are the page's rhythm: keep them.",
    `9. Motion plan. Write it down before building: each animated element, its trigger and its values. It must include the signature moving, the hero product moving, one live demo section, a once-only reveal on every section, and hover states on every card and button. Budget: 2–3 self-running loops on the whole page (the signature counts as one), never two in one viewport; everything else wakes on scroll, hover or the pointer. Copy values from these recipes: ${MOTION_RECIPES.map((r) => `${r.name} (${r.values})`).join(" · ")}. Every loop pauses off screen and shows its finished state under reduced motion. Never \`transition-all\`. Strip kit defaults: recolour any beam, shimmer or spotlight to neutral plus your accent.`,
    "10. End as the structure's closer says: the signature returning, transformed, behind the hero promise. The giant wordmark cropped by the footer is overused in builds.",
  ];
  const brandSteps = [
    `5. Type is yours, never the reference's. Start from one of these pairings picked for this brief: ${fontLines(brief, "brand")}. Hero heading 72–128px at 1440 (check_design fails under ${CALIBER.heroMinPx}px): expressive at 96–128px, or 72–80px when the visual leads. Sans at 60px or more: line-height 0.9–1.1, tracking −0.02 to −0.05em; a serif keeps about 1.2. h2 is about half the hero.`,
    `6. Colour: one hue in 3–5 steps plus about 4 neutrals, taken from the product's own world (its materials, paperwork, place), with a line on where it comes from. The accent appears in about 3 places; any other colour lives inside imagery. Words: hero ≤30, each section 25–60, no block over ${CALIBER.wallWords} words outside an FAQ, about 160–450 on the whole page.`,
    `7. Art direction before layout. (a) The recurring mark: one cheap, ownable device from the product's world, about 20 lines of CSS or SVG, used in at least 70% of sections. (b) The art moments: heavy art (a photo series, a drawn object, a cropped-huge product fragment) in the hero, one mid-page moment and the closer, all made one way, with only the subject changing. (c) The proof between them: the real product built in code. Mark the hero art and each return of the recurring mark with \`data-signature\`, at full strength (no extra opacity): check_design needs it visible on the first screen and at least ${CALIBER.signatureRecur} more times below, a visual in every section, one change of ground and one full-bleed section. Test it by hiding the logo: if the page could belong to any company in the category, the world is too weak.`,
    "8. The first screen: a full nav, a headline of at most 8 words, a subhead and two buttons, the hero art moment across at least half the screen, then a quiet proof strip. Photography must allow commercial use (Unsplash, Pexels): check the URL loads and credit it in an HTML comment. Never an AI-generated or illustrated person, or small cards floating on an image. Put something human or physical inside the product shot instead.",
    "9. Structure: one way to separate sections (1px hairlines, alternating bands, one shaped divider, or large rounded sheets), almost no shadows. Section padding from one token: 40–64px on phones, 96–128px on desktop. A 1200–1440px frame and a 700–760px reading column.",
    `10. Motion is part of the design here too: the hero art moves once (a slow reveal, a parallax at 0.4× scroll, or a small ambient drift of about 4px over 20s), every section reveals once, and cards and buttons have hover states. Recipes: ${MOTION_RECIPES.filter(
      (r) => ["section-reveal", "hero-appear", "card-hover", "crossfade-tabs"].includes(r.id),
    )
      .map((r) => `${r.name} (${r.values})`)
      .join(
        " · ",
      )}. Reduced motion shows the finished state. Add one hand-made detail once or twice. End with a signature that suits the product, not the giant cropped footer wordmark by default.`,
  ];
  const overused = OVERUSED_FONTS_BY_DIRECTION[direction];
  return [
    ...shared,
    ...(product ? ["", ...lookLines(look)] : []),
    ...(product ? productSteps : brandSteps),
    "11. Start from code, best source first. (a) A curated section with a cleaned extraction ('source ready' in `find_sections`): `get_section({ slug, includeSource: true })` and adapt that code instead of redrawing it. (b) Every standard part (tabs, table, chart, code block, command menu, carousel, accordion): `compare_components({ type })` → `get_component_source({ id })`. (c) Hand-write only what neither has, such as the signature and the visual moments.",
    `12. Render desktop and phone, scroll the whole page and watch the motion play: is it alive but calm, does every loop pause off screen, is it distinct? Then the reference test: download the lead section image (\`imageUrl\` from get_section), screenshot your first screen at 1440×900, and look at them side by side. If yours is sparser, smaller, flatter or emptier than the reference (fewer rows, more blank space, no backdrop, a sketch where they show a real app), it reads as AI-made: fix it before anything else. Fix all that, then run \`check_design\` with \`pattern: "landing"\`, \`specs.typeVoice\`, and the section slugs you used as \`references\`. Run it again after every fix until it passes, caliber checks included (${CALIBER_CHECKS.map((c) => `\`${c}\``).join(", ")}): they are the landing gate. Never write an exception for a caliber check: check_design drops them and says so, so fix the page instead.`,
    "Avoid novelty themes (retro, 8-bit, pixel fonts, OS-window chrome, hand-drawn gimmicks) and the template look: a dark gradient with an italic-serif accent word, an eyebrow pill, three icon cards, purple-to-blue gradient blobs, a glow behind every card.",
    `These rules are measured from ${LANDING_CRAFT_SITES.length} shipped homepages and UI kits, read from their open-source code (${LANDING_CRAFT_SITES.map((x) => x.name).join(", ")}). The evidence for each is in this result's \`craft\` field.`,
    "",
    "## Overused: pick something else",
    `- Fonts: ${overused.join(", ")}. Recent builds keep landing on these; avoid them unless the brief truly needs one, and say why if you do.`,
    `- Sections: ${OVERUSED_SECTION_SLUGS.map((x) => `\`${x}\``).join(", ")} have been borrowed too often.`,
    "- Patterns: the giant wordmark cropped by the footer; paper, stamp and carbon-copy textures on software products.",
    ...(product ? ["", ...momentLines()] : []),
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function appScreenPlan(brief: string | undefined): string {
  return [
    "# Building an app screen",
    brief ? `Brief: ${brief}` : null,
    "1. `get_design_playbook({ pattern })` for the screen (`dashboard`, `settings`, `table`, `detail`, `onboarding`, `auth`, `search`, `chat`, `empty-state`, `pricing`, `docs`) and follow every step.",
    "2. `find_references({ pattern })` for real shipped screens of that kind; carry over mechanisms, not skins.",
    "3. Build with real components (`compare_components` → `get_component_source`), render every state, and run `check_design` until it passes.",
  ]
    .filter(Boolean)
    .join("\n");
}

const TARGET_ALIASES: Record<string, BuildTarget> = {
  component: "component",
  components: "component",
  widget: "component",
  "ui-component": "component",
  landing: "landing-page",
  "landing-page": "landing-page",
  landingpage: "landing-page",
  website: "landing-page",
  site: "landing-page",
  homepage: "landing-page",
  "marketing-page": "landing-page",
  page: "landing-page",
  "app-screen": "app-screen",
  app: "app-screen",
  screen: "app-screen",
  dashboard: "app-screen",
  settings: "app-screen",
  "in-app": "app-screen",
};

export function resolveBuildTarget(raw: string): BuildTarget | null {
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/[\s_/]+/g, "-");
  return TARGET_ALIASES[key] ?? null;
}

// Plain words in a brief that settle the target. Page-level words win over component names, and a
// component named "for my website / app" is still a component (that phrase is dropped first).
const BRIEF_SIGNALS: { target: BuildTarget; re: RegExp }[] = [
  {
    target: "landing-page",
    re: /\b(landing[\s-]?pages?|landing|home[\s-]?pages?|web[\s-]?sites?|marketing (?:page|site)s?|product (?:page|site)|launch page|one[\s-]pager)\b/,
  },
  {
    target: "app-screen",
    re: /\b(app[\s-]screens?|(?:in[\s-]app|admin|settings|account|billing|onboarding|inbox|detail) (?:screen|page|view|panel)s?|dashboards?|admin panel|back[\s-]?office|(?:screen|view) (?:in|inside|of) (?:the|my|our|an?) app)\b/,
  },
  {
    target: "component",
    re: /\b(components?|widgets?|date[\s-]?(?:range[\s-]?)?pickers?|color pickers?|time pickers?|combobox(?:es)?|dropdowns?|select(?: menu)?s?|modals?|dialogs?|buttons?|pricing (?:card|table)s?|command (?:menu|palette)s?|toasts?|tooltips?|tabs|accordions?|sliders?|navbars?|nav bars?|sidebars?|data[\s-]?tables?|file (?:upload|uploader|dropzone)s?|avatars?|badges?|breadcrumbs?|pagination|steppers?|carousels?|toggles?|switch(?:es)?|text inputs?|search (?:bar|box|input)s?)\b/,
  },
];
const CONTEXT_PHRASE =
  /\b(?:for|in|on|inside|within|into) (?:my|our|the|a|an|this|their|your) (?:[\w-]+ ){0,3}?(?:web[\s-]?site|site|app|dashboard|landing[\s-]?page|home[\s-]?page|product)\b/g;

/** The target a brief clearly names, or null when it names none or more than one page type. */
export function inferBuildTarget(
  brief: string | undefined,
): { target: BuildTarget; matched: string } | null {
  if (!brief) return null;
  const text = brief.toLowerCase().replace(/\s+/g, " ");
  const core = text.replace(CONTEXT_PHRASE, " ");
  const hits = BRIEF_SIGNALS.map((sig) => {
    const m = sig.re.exec(core);
    return m ? { target: sig.target, matched: m[1] ?? m[0] } : null;
  }).filter((h): h is { target: BuildTarget; matched: string } => h !== null);
  const pages = hits.filter((h) => h.target !== "component");
  if (pages.length > 1) return null;
  if (pages[0]) return pages[0];
  return hits[0] ?? null;
}

/** Argument names agents use for `target` and `brief` instead of the declared ones. */
const TARGET_ARG_ALIASES = ["type", "kind", "what", "buildTarget"] as const;
const BRIEF_ARG_ALIASES = ["description", "prompt", "request"] as const;

const PLANS: Record<
  BuildTarget,
  (brief: string | undefined, direction: LandingDirection, look?: ProductLook) => string
> = {
  component: componentPlan,
  "landing-page": landingPlan,
  "app-screen": appScreenPlan,
};

const NEXT_TOOLS: Record<BuildTarget, string[]> = {
  component: ["compare_components", "search_components", "get_component_source"],
  "landing-page": [
    "get_design_playbook",
    "find_sections",
    "get_section",
    "compare_components",
    "check_design",
  ],
  "app-screen": ["get_design_playbook", "find_references", "compare_components", "check_design"],
};

// ---------------------------------------------------------------------------------------------
// Registration

export function registerSectionTools(
  server: McpServer,
  deps: { site: SiteConfig; recentLooks?: RecentLooksStore; fetch?: typeof fetch },
): void {
  const siteUrl = deps.site.siteUrl;
  const recentLooks = deps.recentLooks ?? defaultRecentLooks();
  const kindList = SECTION_KINDS.join(", ");

  server.registerTool(
    "start_build",
    {
      title: "Start a UI build",
      description:
        'Call first for any UI request. Routes by target: `component` (one UI piece), `landing-page` (a marketing page or website built from sections) or `app-screen` (dashboard, settings, table…). Without `target` it infers one when the brief names it ("landing page", "homepage", "dashboard", "date picker"), and only returns the question to ask the user when it\'s truly unclear. Returns the step-by-step plan and tools for that target.',
      inputSchema: {
        target: z
          .string()
          .max(40)
          .optional()
          .describe(
            "What is being built: `component`, `landing-page` or `app-screen` (plain words like `landing`, `website`, `dashboard` work). Omit if the user hasn't made it clear.",
          ),
        brief: z
          .string()
          .max(500)
          .optional()
          .describe(
            "The user's request in a sentence, e.g. `landing page for an open-source email API`.",
          ),
        direction: z
          .enum(["product", "brand"])
          .optional()
          .describe(
            "Landing pages only. `product` for software (the modern SaaS look, animated and product-led); `brand` for consumer or physical products (an ownable visual world). Inferred from the brief when omitted.",
          ),
        landingStyle: z
          .enum(["bold", "quiet"])
          .optional()
          .describe(
            "Landing pages only. `quiet` when the user asked for a minimal, editorial or type-led page; it relaxes the visual quantity rules (not the quality ones). Default `bold`. Don't pick `quiet` yourself.",
          ),
        ...Object.fromEntries(
          TARGET_ARG_ALIASES.map((k) => [
            k,
            z.string().max(40).optional().describe("Same as `target`."),
          ]),
        ),
        ...Object.fromEntries(
          BRIEF_ARG_ALIASES.map((k) => [
            k,
            z.string().max(500).optional().describe("Same as `brief`."),
          ]),
        ),
      },
      annotations: { title: "Start a UI build", ...READ_ONLY, openWorldHint: false },
    },
    async (args): Promise<CallToolResult> => {
      const raw = args as Record<string, string | undefined>;
      const pick = (keys: readonly string[]) =>
        keys.map((k) => raw[k]?.trim()).find((v): v is string => !!v);
      const rawTarget = pick(["target", ...TARGET_ARG_ALIASES]);
      const brief = pick(["brief", ...BRIEF_ARG_ALIASES]);
      let target: BuildTarget | null;
      let inferred: { matched: string } | null = null;
      if (rawTarget) {
        target = resolveBuildTarget(rawTarget);
        if (!target)
          return fail(
            `Unknown target "${rawTarget}". Use \`component\`, \`landing-page\` or \`app-screen\`, or omit it and pass the request as \`brief\`.`,
          );
      } else {
        const guess = inferBuildTarget(brief);
        if (!guess) {
          return ok(askText(), {
            needsAnswer: true,
            question: "Is this a component, a landing page / website, or an app screen?",
            options: [...BUILD_TARGETS],
            ...(brief ? { brief } : {}),
          });
        }
        target = guess.target;
        inferred = { matched: guess.matched };
      }
      const direction: LandingDirection =
        raw.direction === "brand" || raw.direction === "product"
          ? raw.direction
          : inferLandingDirection(brief);
      // Product landing pages get a look that rotates away from the recent ones (same brief, same look).
      const look =
        target === "landing-page" && direction === "product"
          ? await assignProductLook(brief, recentLooks)
          : undefined;
      const quiet = target === "landing-page" && raw.landingStyle === "quiet";
      const plan = `${quiet ? `${QUIET_LANDING_NOTE}\n\n` : ""}${PLANS[target](brief, direction, look)}`;
      const text = inferred
        ? `Target inferred from the brief: \`${target}\` (it says "${inferred.matched}"). If that's wrong, call start_build again with \`target\` set.\n\n${plan}`
        : plan;
      return ok(text, {
        needsAnswer: false,
        target,
        ...(inferred ? { inferred: true, inferredFrom: inferred.matched } : {}),
        nextTools: NEXT_TOOLS[target],
        ...(target === "landing-page"
          ? {
              direction,
              landingStyle: quiet ? "quiet" : "bold",
              fonts: pickFontPairings(brief, direction),
              ...(look ? { look } : {}),
              sectionKinds: sectionKindCounts(),
              craft: {
                rules: craftFor(direction),
                motion: MOTION_RECIPES,
                sites: LANDING_CRAFT_SITES,
                lookSites: LOOK_SITES,
              },
            }
          : {}),
      });
    },
  );

  server.registerTool(
    "find_sections",
    {
      title: "Find landing-page sections",
      description: `Curated sections of real, open-source homepages (${SECTIONS.length} today), each traced to its source at a pinned commit: what it is, why it works, an image, extractability, and whether a cleaned React extraction is ready. Results differ by site. Kinds: ${kindList}. Use for landing pages and marketing sites; follow with get_section for the build details.`,
      inputSchema: {
        kind: z
          .string()
          .min(2)
          .max(40)
          .optional()
          .describe(
            "Section kind, e.g. `hero`, `bento`, `features`, `testimonials`, `cta` (aliases like `carousel` work).",
          ),
        query: z
          .string()
          .max(200)
          .optional()
          .describe(
            "Free text: the audience and product (`physiotherapists booking app`) or a technique (`code editor`, `scroll`). With `kind` it only ranks, so pass the brief's words to get picks for this product.",
          ),
        extractability: z
          .enum(["clean", "moderate", "hard"])
          .optional()
          .describe(
            "Only sections at most this hard to lift (`clean` = 1–2 files, common libraries).",
          ),
        limit: z.number().int().min(1).max(30).default(6),
        includeImages: z
          .boolean()
          .default(true)
          .describe(
            "Attach inline preview thumbnails for up to 4 returned sections so you can inspect visual taste directly. Set false for text-only output.",
          ),
      },
      annotations: { title: "Find landing-page sections", ...READ_ONLY, openWorldHint: false },
    },
    async (args): Promise<CallToolResult> => {
      const kind = args.kind ? resolveSectionKind(args.kind) : null;
      if (args.kind && !kind)
        return fail(`Unknown section kind "${args.kind}". Use one of: ${kindList}.`);
      if (!kind && !args.query) {
        const counts = sectionKindCounts().filter((c) => c.count > 0);
        return ok(
          `Pass \`kind\` or \`query\`. Curated kinds: ${counts.map((c) => `\`${c.kind}\` (${c.count})`).join(", ")}.`,
          { kinds: counts },
        );
      }
      const matched = findSections({
        kind: kind ?? undefined,
        query: args.query,
        extractability: args.extractability,
        limit: args.limit,
      });
      const found = matched.map((s) => sectionView(s, siteUrl));
      if (!found.length) {
        return ok(
          `No curated ${kind ? SECTION_KIND_LABELS[kind].toLowerCase() : ""} sections match${args.query ? ` "${args.query}"` : ""}. Try a broader query, drop \`extractability\`, or use find_references for whole pages.`,
          { sections: [], usage: USAGE },
        );
      }
      const images = args.includeImages
        ? await fetchInlineImages(
            matched.map((s) => ({ allowedOrigin: siteUrl, paths: [s.card, s.image] })),
            { fetch: deps.fetch, maxCount: 4 },
          )
        : [];
      const head = `${found.length} ${kind ? SECTION_KIND_LABELS[kind].toLowerCase() : ""} section${found.length === 1 ? "" : "s"} from shipped sites:`;
      const text = [
        head.replace(/\s+/g, " "),
        "",
        ...found.map(sectionBullet),
        "",
        "Next: `get_section({ slug })` for technique, specs, source lines and code.",
        USAGE,
      ].join("\n");
      return ok(text, { sections: found, usage: USAGE }, images);
    },
  );

  server.registerTool(
    "get_section",
    {
      title: "Get section details",
      description:
        "Everything to rebuild one curated section: how it's built, why it works, measured specs (layout, type, colour, motion), GitHub links to the exact source lines, dependencies, what brand material to strip, the licence credit, an inline visual preview, and the cleaned React source when one is ready (`includeSource`).",
      inputSchema: {
        slug: z
          .string()
          .min(2)
          .max(80)
          .regex(/^[a-z0-9-]+$/)
          .describe("Slug from find_sections."),
        includeSource: z
          .boolean()
          .default(true)
          .describe("Include the cleaned React extraction when the section has one."),
        includeImage: z
          .boolean()
          .default(true)
          .describe(
            "Attach an inline visual preview of the section. Set false for text-only output.",
          ),
      },
      annotations: { title: "Get section details", ...READ_ONLY, openWorldHint: false },
    },
    async (args): Promise<CallToolResult> => {
      const s = getSection(args.slug);
      if (!s) return fail(`No section "${args.slug}". Call find_sections to list slugs.`);
      const d = sectionDetail(s, siteUrl);
      const src = args.includeSource && s.extracted ? getSectionSource(s.extracted) : undefined;
      const images = args.includeImage
        ? await fetchInlineImages([{ allowedOrigin: siteUrl, paths: [s.image, s.card] }], {
            fetch: deps.fetch,
            maxCount: 1,
          })
        : [];
      const lines = [
        `# ${s.name}`,
        `${s.site.name} · ${SECTION_KIND_LABELS[s.kind]} · ${s.extractability} to lift · ${s.site.licence}`,
        `Image: ${d.imageUrl}`,
        "",
        "## Why it works",
        s.whyItWorks,
        "",
        "## How it's built",
        s.technique,
        "",
        "## Specs (theirs)",
        d.specsNote,
        ...Object.entries(s.specs).map(([k, v]) => `- **${k}**: ${v}`),
        "",
        "## Source",
        ...s.files.map((f) => `- ${f.path}${f.lines ? ` (lines ${f.lines})` : ""}: ${f.url}`),
        s.deps.length
          ? `Dependencies: ${s.deps.join(", ")}`
          : "Dependencies: none beyond the framework.",
        `Extractability: ${s.extractabilityWhy}`,
        "",
        "## Leave behind",
        ...s.strip.map((x) => `- ${x}`),
        "",
        `Credit: ${d.credit}`,
      ];
      if (src) {
        lines.push(
          "",
          `## Cleaned source (React 19${src.deps.includes("motion") ? " + motion" : ""}${src.tailwind ? " + Tailwind v4" : ""}, brand stripped)`,
          `Entry: \`${src.entry}\`. Swap the placeholder copy and colours for the project's own.`,
          ...src.files.flatMap((f) => [
            "",
            `### ${f.path}`,
            `\`\`\`${f.path.endsWith(".css") ? "css" : "tsx"}`,
            f.code.trimEnd(),
            "```",
          ]),
        );
      } else if (s.extracted) {
        lines.push(
          "",
          "A cleaned React extraction is available: call again with `includeSource: true`.",
        );
      }
      lines.push("", USAGE);
      return ok(
        lines.join("\n"),
        {
          section: d,
          ...(src ? { source: src } : {}),
          usage: USAGE,
        },
        images,
      );
    },
  );
}
