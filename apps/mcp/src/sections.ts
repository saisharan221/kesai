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
  findSections,
  getSection,
  getSectionSource,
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

export const SECTION_TOOL_NAMES = ["start_build", "find_sections", "get_section"] as const;

export const BUILD_TARGETS = ["component", "landing-page", "app-screen"] as const;
export type BuildTarget = (typeof BUILD_TARGETS)[number];

/** Connect-time instructions: route every UI request through start_build. */
export const START_INSTRUCTIONS =
  "For any UI request, call start_build first. It routes by what is being built: `component` (one UI piece: a date picker, pricing card, command menu), `landing-page` (a marketing page or website made of sections) or `app-screen` (a dashboard, settings, table or other in-product screen). If the user has not made that clear, ask them which one before building; never guess.";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true } as const;

const USAGE =
  "Study the mechanism, then build it with your own brand: never ship their copy, logos, imagery, wordmarks or brand colours (see `strip`). Keep the licence credit when you reuse code.";

function fail(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

function ok(text: string, data: Record<string, unknown>): CallToolResult {
  return {
    content: [
      { type: "text", text },
      { type: "text", text: JSON.stringify(data) },
    ],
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

function landingPlan(brief: string | undefined): string {
  const counts = new Map(sectionKindCounts().map((c) => [c.kind, c.count]));
  const kinds = LANDING_ORDER.filter((k) => (counts.get(k) ?? 0) > 0)
    .map((k) => `\`${k}\` (${counts.get(k)})`)
    .join(", ");
  return [
    "# Building a landing page",
    brief ? `Brief: ${brief}` : null,
    "Build it from sections that real products shipped, not from a template.",
    '1. `get_design_playbook({ pattern: "landing", mode: "website" })` and write the brief: who visits, what they must understand, the one action.',
    "2. Plan the page as a list of sections, ordered by the visitor's next question (what is it, does it work, how, who uses it, what does it cost, start). One idea per section. Most pages need 4–7; don't pad.",
    `3. For each section, call \`find_sections({ kind })\`. Curated kinds: ${kinds}. Open each \`imageUrl\`, pick the one whose mechanism fits this product, and say what you carry over and what you leave out.`,
    "4. `get_section({ slug })` for the pick: technique, specs, exact source lines, and a cleaned React extraction when `sourceReady` is true. Adapt the mechanism to the brand; follow its `strip` list.",
    "5. Fill the parts with real components (`compare_components`, `get_component_source`): nav, buttons, tabs, accordion, inputs.",
    "6. Vary scale and rhythm between sections; the hero shows the real product or a made visual. Render phone, tablet, dark and reduced motion, then run `check_design` until it passes.",
    "Avoid novelty themes (retro, 8-bit, hand-drawn, manga) and the template look: a dark gradient with an italic-serif accent word, an eyebrow pill, three icon cards.",
  ]
    .filter(Boolean)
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

const PLANS: Record<BuildTarget, (brief?: string) => string> = {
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

export function registerSectionTools(server: McpServer, deps: { site: SiteConfig }): void {
  const siteUrl = deps.site.siteUrl;
  const kindList = SECTION_KINDS.join(", ");

  server.registerTool(
    "start_build",
    {
      title: "Start a UI build",
      description:
        "Call first for any UI request. Routes by target: `component` (one UI piece), `landing-page` (a marketing page or website built from sections) or `app-screen` (dashboard, settings, table…). Omit `target` when the user hasn't said which, and it returns the question to ask them. Returns the step-by-step plan and tools for that target.",
      inputSchema: {
        target: z
          .enum(BUILD_TARGETS)
          .optional()
          .describe("What is being built. Omit if the user hasn't made it clear."),
        brief: z
          .string()
          .max(500)
          .optional()
          .describe(
            "The user's request in a sentence, e.g. `landing page for an open-source email API`.",
          ),
      },
      annotations: { title: "Start a UI build", ...READ_ONLY, openWorldHint: false },
    },
    async (args): Promise<CallToolResult> => {
      if (!args.target) {
        return ok(askText(), {
          needsAnswer: true,
          question: "Is this a component, a landing page / website, or an app screen?",
          options: [...BUILD_TARGETS],
        });
      }
      const text = PLANS[args.target](args.brief);
      return ok(text, {
        needsAnswer: false,
        target: args.target,
        nextTools: NEXT_TOOLS[args.target],
        ...(args.target === "landing-page" ? { sectionKinds: sectionKindCounts() } : {}),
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
            "Free text, e.g. `code editor`, `scroll`, `dark product screenshot`, `pricing`.",
          ),
        extractability: z
          .enum(["clean", "moderate", "hard"])
          .optional()
          .describe(
            "Only sections at most this hard to lift (`clean` = 1–2 files, common libraries).",
          ),
        limit: z.number().int().min(1).max(12).default(5),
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
      const found = findSections({
        kind: kind ?? undefined,
        query: args.query,
        extractability: args.extractability,
        limit: args.limit,
      }).map((s) => sectionView(s, siteUrl));
      if (!found.length) {
        return ok(
          `No curated ${kind ? SECTION_KIND_LABELS[kind].toLowerCase() : ""} sections match${args.query ? ` "${args.query}"` : ""}. Try a broader query, drop \`extractability\`, or use find_references for whole pages.`,
          { sections: [], usage: USAGE },
        );
      }
      const head = `${found.length} ${kind ? SECTION_KIND_LABELS[kind].toLowerCase() : ""} section${found.length === 1 ? "" : "s"} from shipped sites:`;
      const text = [
        head.replace(/\s+/g, " "),
        "",
        ...found.map(sectionBullet),
        "",
        "Next: `get_section({ slug })` for technique, specs, source lines and code.",
        USAGE,
      ].join("\n");
      return ok(text, { sections: found, usage: USAGE });
    },
  );

  server.registerTool(
    "get_section",
    {
      title: "Get section details",
      description:
        "Everything to rebuild one curated section: how it's built, why it works, measured specs (layout, type, colour, motion), GitHub links to the exact source lines, dependencies, what brand material to strip, the licence credit, and the cleaned React source when one is ready (`includeSource`).",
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
      },
      annotations: { title: "Get section details", ...READ_ONLY, openWorldHint: false },
    },
    async (args): Promise<CallToolResult> => {
      const s = getSection(args.slug);
      if (!s) return fail(`No section "${args.slug}". Call find_sections to list slugs.`);
      const d = sectionDetail(s, siteUrl);
      const src = args.includeSource && s.extracted ? getSectionSource(s.extracted) : undefined;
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
        "## Specs",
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
      return ok(lines.join("\n"), {
        section: d,
        ...(src ? { source: src } : {}),
        usage: USAGE,
      });
    },
  );
}
