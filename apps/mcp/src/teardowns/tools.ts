// Kesai Teardowns on MCP: the agent loop for putting one part of a real open-source product into
// your own app. find_teardown → get_part_dossier → get_build_kit → (install) → verify_build, with
// get_design_md for the product's design system. get_site / find_components_like (sites.ts) stay
// for backward compatibility.

import { copyVerdict, typeLabel } from "@cc/core";
import type { PartKit, PartVerification } from "@cc/core/sites";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { type CatalogProvider, previewAssetUrl, typeSlug } from "../data.ts";
import type { SiteConfig } from "../env.ts";
import {
  fail,
  findPart,
  guard,
  ok,
  type PartRecord,
  partIsLegacy,
  partView,
  type SiteDetailRecord,
  type SiteRecord,
  type SitesProvider,
  siteSlugSchema,
  sourceView,
} from "../sites.ts";
import { type Candidate, parseQuery, rank } from "./rank.ts";
import { REBUILD_LIKE_SKILL } from "./skills.ts";
import { readVerifyResult, specCommand, VERIFY_OUTPUT_GUIDE, verifyCommand } from "./verify.ts";

export const TEARDOWN_TOOL_NAMES = [
  "find_teardown",
  "get_part_dossier",
  "get_build_kit",
  "verify_build",
  "get_design_md",
] as const;
export const TEARDOWN_PROMPT_NAMES = ["rebuild_like"] as const;
export const TEARDOWN_RESOURCE_URIS = ["kesai://skills/rebuild-like"] as const;

export const TEARDOWN_INSTRUCTIONS =
  "To put a part of a real product into the user's app (\"a command menu like Twenty's\"), follow the rebuild_like prompt: find_teardown → get_part_dossier → get_build_kit → install → verify_build until it passes. Never copy code from a copyleft original; use the kit.";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true } as const;
const partSchema = z
  .string()
  .min(1)
  .max(80)
  .describe(
    "Part as `<screen>/<part>` (from find_teardown), a part slug, or words from its label.",
  );

interface Deps {
  sites: SitesProvider;
  catalog: CatalogProvider;
  site: SiteConfig;
  fetch?: typeof fetch;
}

type Found = { detail: SiteDetailRecord; part: PartRecord };

async function locate(
  provider: SitesProvider,
  siteSlug: string,
  query: string,
): Promise<Found | string> {
  const detail = await provider.getSite(siteSlug);
  if (!detail)
    return `No site \`${siteSlug}\` on Kesai. Call find_teardown with what you want to build.`;
  const part = findPart(detail.parts, query);
  if (!part)
    return `No part "${query}" on ${detail.site.name}. Parts: ${detail.parts.map((p) => `${p.screenSlug}/${p.slug} (${p.label})`).join(", ") || "none yet"}.`;
  return { detail, part };
}

/**
 * The published verification in one line: original vs kit behaviour, then the visual score with
 * its per-state spread and the lowest state named, e.g.
 * "Original 8/10 · Kit 10/10 · visual 0.71 (0.42–0.90; lowest default (phone) 0.42)".
 */
export function verificationSummary(v: PartVerification | null | undefined) {
  if (!v) return null;
  const kit = `${v.behaviour.passed}/${v.behaviour.total}`;
  const original = v.original
    ? `${v.original.behaviour.passed}/${v.original.behaviour.total}`
    : null;
  const visual = v.visual?.score ?? null;
  const states = [...(v.visual?.perState ?? [])].sort((a, b) => a.score - b.score);
  const low = states[0];
  const high = states[states.length - 1];
  const lowest = low ? { state: low.state, variant: low.variant, score: low.score } : null;
  const spread = low && high ? { min: low.score, max: high.score } : null;
  // Checks the original fails and the kit passes: what installing the kit buys.
  const kitPass = new Set(v.behaviour.checks.filter((c) => c.pass).map((c) => c.id));
  const fixed = (v.original?.behaviour.checks ?? [])
    .filter((c) => !c.pass && kitPass.has(c.id))
    .map((c) => c.id);
  const visualText =
    visual === null
      ? null
      : `visual ${visual.toFixed(2)}${spread && lowest && states.length > 1 ? ` (${spread.min.toFixed(2)}–${spread.max.toFixed(2)}; lowest ${lowest.state} (${lowest.variant}) ${lowest.score.toFixed(2)})` : ""}`;
  return {
    kit,
    original,
    visual,
    lowest,
    spread,
    fixed,
    checkedAt: v.checkedAt,
    line: [original ? `Original ${original}` : null, `Kit ${kit}`, visualText]
      .filter(Boolean)
      .join(" · "),
  };
}

/** The dossier's verification section: the summary line, then what the kit fixes. */
function verificationLines(v: PartVerification | null | undefined): string[] {
  const sum = verificationSummary(v);
  if (!sum) return ["Not verified yet: no published @kesai/verify run for this part."];
  return [
    `${sum.line} (checked ${sum.checkedAt.slice(0, 10)}).`,
    sum.fixed.length ? `The kit passes what the original fails: ${sum.fixed.join(", ")}.` : null,
  ].filter((l): l is string => l !== null);
}

const ref = (p: PartRecord) => `${p.screenSlug}/${p.slug}`;

/**
 * The two things an agent gets wrong after install: how to wire the component and whose look it
 * carries. Read from the kit record when it says (`wiring`, `theme`); otherwise say it doesn't.
 */
export function kitUsage(kit: PartKit): { wiring: string; theme: string } {
  const main = kit.files.find((f) => !/\.(spec|test)\.[jt]sx?$/.test(f)) ?? kit.files[0];
  return {
    wiring: kit.wiring?.trim()
      ? kit.wiring.trim()
      : `the kit record doesn't say; follow the usage example in \`${main}\` and pass every prop it marks required before you verify (a missing handler fails behaviour checks).`,
    theme: kit.theme?.trim()
      ? kit.theme.trim()
      : "the kit record doesn't say whether it carries the original's look or takes your theme; get_design_md has the original's tokens to compare.",
  };
}

/** What the original's licence means for a closed-source app, and the default route. */
export function licenceRoute(owner: SiteRecord) {
  const v = copyVerdict(owner.licence);
  return {
    original: owner.licence ?? null,
    policy: v.policy,
    canCopyIntoClosedSource: v.canCopyIntoClosedSource,
    meaning: v.reason,
    defaultRoute: v.canCopyIntoClosedSource ? ("extract" as const) : ("rebuild" as const),
  };
}

function kitLicenceMeaning(kit: PartKit, owner: SiteRecord): string {
  const kitVerdict = copyVerdict(kit.licence);
  const orig = licenceRoute(owner);
  if (kit.kind === "rebuild") {
    const why = orig.canCopyIntoClosedSource
      ? `The original (${orig.original ?? "no licence"}) could be copied, but this part is rebuilt (e.g. to drop product-only dependencies).`
      : `The original is ${orig.original ?? "unlicensed"}. ${orig.meaning} So the default is a rebuild: written from a behaviour spec by someone who never saw the source.`;
    return `${why} The kit's own code: ${kitVerdict.reason}`;
  }
  return `Extracted from the original (${kit.licence}). ${kitVerdict.reason} Keep the credit header in every file.`;
}

function measured(detail: SiteDetailRecord, part: PartRecord) {
  const screen = detail.screens.find((s) => s.slug === part.screenSlug);
  const box = part.box;
  const size =
    screen?.width && screen.height && box
      ? { width: Math.round(box.w * screen.width), height: Math.round(box.h * screen.height) }
      : null;
  const specs = screen?.specs ?? null;
  if (!size && !specs) return null;
  return {
    screen: screen
      ? { slug: screen.slug, width: screen.width ?? null, height: screen.height ?? null }
      : null,
    partSizePx: size,
    typeSizes: specs?.typeSizes ?? null,
    fonts: specs?.fonts ?? null,
    spacing: specs?.spacing ?? null,
    radius: specs?.radius ?? null,
    controlHeight: (specs as { controlHeight?: number } | null)?.controlHeight ?? null,
    palette: (specs as { palette?: Record<string, string> } | null)?.palette ?? null,
    method: "measured from the rendered DOM at capture time",
  };
}

export function registerTeardownTools(server: McpServer, deps: Deps): void {
  const { sites: provider, catalog, site } = deps;
  const doFetch = deps.fetch ?? fetch;

  // -------------------------------------------------------------------------------------------
  server.registerTool(
    "find_teardown",
    {
      title: "Find a teardown part",
      description:
        "Start here when the user wants a part of a real product in their app, e.g. \"command menu like Twenty's but lighter\". Ranks parts across every product Kesai has torn down. Each result has its licence route, whether an installable kit exists, its verification and the reasons it ranked. Next: get_part_dossier with the result's `site` and `part`.",
      inputSchema: {
        query: z.string().min(2).max(200).describe("What to build, in the user's words."),
        componentType: z
          .string()
          .min(1)
          .max(64)
          .optional()
          .describe("Only parts of this type, e.g. `command-menu`, `dialog`."),
        limit: z.number().int().min(1).max(10).default(5),
        includeLegacy: z
          .boolean()
          .default(false)
          .describe("Also rank old public captures without source, states or a11y records."),
      },
      annotations: { title: "Find a teardown part", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const all = await provider.listSites();
      const details = (await Promise.all(all.map((s) => provider.getSite(s.slug)))).filter(
        (d): d is SiteDetailRecord => d !== null,
      );
      const candidates: Candidate[] = details.flatMap((d) =>
        d.parts
          .filter((part) => args.includeLegacy || !partIsLegacy(part))
          .map((part) => ({ site: d.site, part })),
      );
      const intent = parseQuery(args.query, all);
      const type = args.componentType ? typeSlug(args.componentType) : undefined;
      const ranked = rank(candidates, intent, type, args.limit);
      const results = ranked.map((r) => ({
        site: r.site.slug,
        part: ref(r.part),
        product: r.site.name,
        label: r.part.label,
        summary: r.part.summary ?? null,
        componentType: r.part.componentType,
        image: r.part.crop ? previewAssetUrl(site.previewOrigin, r.part.crop) : null,
        licence: licenceRoute(r.site),
        kit: r.part.kit ? { kind: r.part.kit.kind, licence: r.part.kit.licence } : null,
        verification: verificationSummary(r.part.verification),
        score: r.score,
        why: r.why,
      }));
      const intentOut = {
        words: intent.tokens,
        namedProducts: intent.sites,
        lighter: intent.lighter,
        accessible: intent.accessible,
        permissive: intent.permissive,
      };
      if (!results.length) {
        const types = [...new Set(candidates.map((c) => c.part.componentType))];
        return ok(
          `No teardown part matches "${args.query}"${type ? ` of type \`${type}\`` : ""}. Torn-down types so far: ${types.map((t) => `\`${t}\``).join(", ") || "none"}. For other types use compare_components.`,
          { query: args.query, intent: intentOut, results: [] },
          provider.configured,
        );
      }
      const md = [
        `Teardown parts for "${args.query}":`,
        ...results.map(
          (r, i) =>
            `${i + 1}. **${r.product}: ${r.label}** (\`site: "${r.site}", part: "${r.part}"\`) · ${r.licence.original ?? "no licence"} → ${r.licence.defaultRoute}${r.kit ? ` · kit: ${r.kit.kind}` : " · no kit yet"}${r.verification ? ` · ${r.verification.line}` : ""}${r.summary ? `\n   ${r.summary}` : ""}\n   Why: ${r.why.join("; ")}`,
        ),
        "",
        "Next: get_part_dossier with the chosen `site` and `part`.",
      ].join("\n");
      return ok(md, { query: args.query, intent: intentOut, results }, provider.configured);
    }),
  );

  // -------------------------------------------------------------------------------------------
  server.registerTool(
    "get_part_dossier",
    {
      title: "Get part dossier",
      description:
        "Everything Kesai knows about one part, so you can build it without reading the original's code. Covers: source at the pinned commit, captured states with image URLs, keyboard and axe results, measured values (size, type, spacing, radius, palette), closest installable components with what each lacks, and the licence verdict. Call after find_teardown and before get_build_kit.",
      inputSchema: { site: siteSlugSchema.describe("Site slug, e.g. `twenty`."), part: partSchema },
      annotations: { title: "Get part dossier", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const found = await locate(provider, args.site, args.part);
      if (typeof found === "string")
        return provider.configured ? fail(found) : ok(found, { site: args.site }, false);
      const { detail, part } = found;
      const v = await partView(part, detail.site, catalog, site);
      const route = licenceRoute(detail.site);
      const data = {
        site: detail.site.slug,
        part: ref(part),
        product: detail.site.name,
        label: v.label,
        componentType: v.componentType,
        kesaiUrl: v.kesaiUrl,
        image: v.image,
        summary: part.summary ?? null,
        description: v.style,
        source: v.source,
        version: detail.site.version ?? null,
        states: v.states,
        a11y: v.a11y,
        measured: measured(detail, part),
        matches: v.matches,
        noMatch: v.noMatch,
        licence: { ...route, repo: sourceView(detail.site)?.repo ?? null },
        kit: part.kit
          ? { kind: part.kit.kind, licence: part.kit.licence, installCmd: part.kit.installCmd }
          : null,
        verification: part.verification ?? null,
        verificationSummary: verificationSummary(part.verification),
      };
      const kb = v.a11y?.keyboard ?? [];
      const failsKb = kb.filter((k) => !k.pass);
      const m = data.measured;
      const md = [
        `**${data.product}: ${data.label}** · ${typeLabel(data.componentType)} (${data.kesaiUrl})`,
        [data.summary, data.description].filter(Boolean).join(" "),
        "",
        "**Source**",
        data.source
          ? `\`${data.source.component}\` at ${data.version ? `${data.version.tag} (${data.version.commit.slice(0, 7)})` : "the captured version"}: ${data.source.url}`
          : "Not traced to source.",
        "",
        "**States**",
        ...data.states.map(
          (s) =>
            `- ${s.state}${s.note ? `: ${s.note}` : ""}${
              Object.keys(s.images).length
                ? ` (${Object.entries(s.images)
                    .map(([k, u]) => `[${k}](${u})`)
                    .join(" ")})`
                : ""
            }`,
        ),
        "",
        "**Accessibility**",
        v.a11y
          ? `Role \`${v.a11y.role ?? "none"}\` · keyboard ${kb.length - failsKb.length}/${kb.length} pass · axe ${v.a11y.axe?.violations ?? "not run"} violations`
          : "Not checked.",
        ...failsKb.map((k) => `- Fails: ${k.check}${k.note ? `: ${k.note}` : ""}`),
        "",
        "**Measured**",
        m
          ? [
              m.partSizePx ? `${m.partSizePx.width}×${m.partSizePx.height}px` : null,
              m.typeSizes ? `type ${m.typeSizes.join("/")}px` : null,
              m.fonts ? m.fonts.join(", ") : null,
              m.spacing ? `spacing ${m.spacing.join("/")}` : null,
              m.radius ? `radius ${m.radius.join("/")}` : null,
              m.controlHeight ? `controls ${m.controlHeight}px` : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : "No measurements.",
        "",
        "**Closest components**",
        ...(data.noMatch
          ? [`None close enough: ${data.noMatch.reason}`]
          : data.matches.length
            ? data.matches.map(
                (x) =>
                  `- ${x.library} ${x.title} (\`${x.id}\`)${x.grade ? ` · ${x.grade}` : ""}${x.diff?.missing.length ? `\n  Lacks: ${x.diff.missing.join("; ")}` : ""}${x.diff?.differs.length ? `\n  Differs: ${x.diff.differs.join("; ")}` : ""}`,
              )
            : ["None: no recorded match resolves to a component in this catalogue."]),
        "",
        "**Verification**",
        ...verificationLines(part.verification),
        "",
        "**Licence**",
        `${route.meaning} Default route: ${route.defaultRoute}.`,
        "",
        `Next: get_build_kit({ site: "${data.site}", part: "${data.part}" }).`,
      ].join("\n");
      return ok(md, data, provider.configured);
    }),
  );

  // -------------------------------------------------------------------------------------------
  server.registerTool(
    "get_build_kit",
    {
      title: "Get build kit",
      description:
        "The installable kit for a part: kind (extracted or clean-room rebuild), its licence and what that means for a closed-source app, the install command, files, the original's failures it fixes, and the credit to keep. For a copyleft original, says why the default is a rebuild. Call after get_part_dossier, then run `installCmd` and verify_build.",
      inputSchema: { site: siteSlugSchema.describe("Site slug, e.g. `twenty`."), part: partSchema },
      annotations: { title: "Get build kit", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const found = await locate(provider, args.site, args.part);
      if (typeof found === "string")
        return provider.configured ? fail(found) : ok(found, { site: args.site }, false);
      const { detail, part } = found;
      const route = licenceRoute(detail.site);
      const kit = part.kit;
      if (!kit) {
        const v = await partView(part, detail.site, catalog, site);
        // Reviewed matches first (exact, close, adapt), as partView orders them; at most three.
        const startFrom = v.matches
          .filter((m) => m.grade)
          .slice(0, 3)
          .map((m) => ({
            id: m.id,
            library: m.library,
            title: m.title,
            grade: m.grade,
            installCmd: m.installCmd ?? null,
            licence: m.licence ?? null,
            add: m.diff?.missing ?? [],
            differs: m.diff?.differs ?? [],
          }));
        const best = startFrom[0] ?? null;
        const data = {
          site: detail.site.slug,
          part: ref(part),
          kit: null,
          licence: route,
          startFrom,
          fallback: best,
        };
        const md = [
          `No kit for ${detail.site.name}: ${part.label}. Kesai has nothing to install for this part yet.`,
          `${route.meaning} ${
            route.canCopyIntoClosedSource
              ? "You may extract it yourself with the credit and licence notice kept."
              : "Do not copy its code; rebuild from the dossier's states and keyboard checks."
          }`,
          "",
          startFrom.length
            ? `Start from a reviewed match and adapt it:\n${startFrom
                .map(
                  (m) =>
                    `- ${m.library} ${m.title} (\`${m.id}\`) · ${m.grade}${m.installCmd ? ` · \`${m.installCmd}\`` : ""}${m.add.length ? `\n  Add:${m.add.map((x) => `\n    - ${x}`).join("")}` : ""}${m.differs.length ? `\n  Differs:${m.differs.map((x) => `\n    - ${x}`).join("")}` : ""}`,
                )
                .join("\n")}`
            : "No reviewed match to start from either: build from get_part_dossier's states, measurements and keyboard checks.",
        ].join("\n");
        return ok(md, data, provider.configured);
      }
      const meaning = kitLicenceMeaning(kit, detail.site);
      const { wiring, theme } = kitUsage(kit);
      // The original's keyboard failures the kit doesn't claim to fix ship with it (extracted kits).
      const fixed = new Set(kit.fixes.map((f) => f.check));
      const inherited = (part.a11y?.keyboard ?? [])
        .filter((k) => !k.pass && !(k.id && fixed.has(k.id)))
        .map((k) => ({ id: k.id ?? null, check: k.check }));
      const data = {
        site: detail.site.slug,
        part: ref(part),
        kit: {
          kind: kit.kind,
          licence: kit.licence,
          licenceMeaning: meaning,
          registryUrl: kit.registryUrl,
          installCmd: kit.installCmd,
          files: kit.files,
          fixes: kit.fixes,
          credit: kit.credit,
          basis: kit.basis ?? null,
          cleanRoom: kit.cleanRoom ?? null,
        },
        wiring,
        theme,
        inherited,
        original: route,
        verification: part.verification ?? null,
        verificationSummary: verificationSummary(part.verification),
        next: verifyCommand(detail.site.slug, part.slug),
        spec: specCommand(kit.files),
      };
      const md = [
        `**${detail.site.name}: ${part.label}** · ${kit.kind === "rebuild" ? "clean-room rebuild" : "extracted"} · ${kit.licence}`,
        meaning,
        "",
        "Install (in the project root; needs components.json, else run `npx shadcn init` first):",
        "```sh",
        kit.installCmd,
        "```",
        kit.files.length ? `Files: ${kit.files.map((f) => `\`${f}\``).join(", ")}` : null,
        `Wire: ${wiring}`,
        `Theme: ${theme}`,
        specCommand(kit.files)
          ? `Ships a portable behaviour spec: \`${specCommand(kit.files)}\``
          : null,
        kit.basis ? `Built on: ${kit.basis.library} ${kit.basis.item}` : null,
        kit.fixes.length
          ? `Fixes the original's failures:\n${kit.fixes.map((f) => `- ${f.check}: ${f.note}`).join("\n")}`
          : null,
        inherited.length
          ? `Still fails like the original (the kit doesn't fix these; fix them in your copy or expect them in verify): ${inherited.map((k) => k.check).join("; ")}.`
          : null,
        kit.cleanRoom
          ? `Clean room: written from \`${kit.cleanRoom.specPath}\`; the builder never saw the source.`
          : null,
        `Credit to keep: ${kit.credit || "none stated"}`,
        part.verification
          ? `Published verification: ${verificationSummary(part.verification)?.line}.`
          : "Not verified yet.",
        "",
        `Next: install, render it, then verify_build({ site: "${data.site}", part: "${data.part}" }).`,
      ]
        .filter((l) => l !== null)
        .join("\n");
      return ok(md, data, provider.configured);
    }),
  );

  // -------------------------------------------------------------------------------------------
  server.registerTool(
    "verify_build",
    {
      title: "Verify your build",
      description:
        "Checks that the part you installed behaves like the published kit. Call it without `result` to get the exact `@kesai/verify` command to run against your dev server. Then call it again with the command's JSON output as `result`. It compares that output with the published verification and lists what to fix. Repeat until the verdict is pass.",
      inputSchema: {
        site: siteSlugSchema.describe("Site slug, e.g. `twenty`."),
        part: partSchema,
        url: z
          .string()
          .url()
          .max(300)
          .optional()
          .describe("Where the part renders in your app, e.g. `http://localhost:5173/demo`."),
        result: z
          .string()
          .min(2)
          .max(60_000)
          .optional()
          .describe("The JSON @kesai/verify printed, unchanged."),
      },
      annotations: { title: "Verify your build", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const found = await locate(provider, args.site, args.part);
      if (typeof found === "string")
        return provider.configured ? fail(found) : ok(found, { site: args.site }, false);
      const { detail, part } = found;
      const command = verifyCommand(detail.site.slug, part.slug, args.url);
      const spec = specCommand(part.kit?.files ?? [], args.url);
      const published = part.verification ?? null;
      if (!args.result) {
        const md = [
          "Run this with your dev server up:",
          "```sh",
          command,
          "```",
          spec ? `No install: \`${spec}\` runs the same behaviour checks.` : null,
          ...VERIFY_OUTPUT_GUIDE.map((l) => `- ${l}`),
          published
            ? `Published: ${verificationSummary(published)?.line} (${published.checkedAt}).`
            : "No published verification yet: your result is read against a 0.9 visual floor and all-pass behaviour.",
        ]
          .filter((l) => l !== null)
          .join("\n");
        return ok(
          md,
          {
            command,
            spec,
            howToRead: VERIFY_OUTPUT_GUIDE,
            published,
            publishedSummary: verificationSummary(published),
          },
          provider.configured,
        );
      }
      const reading = readVerifyResult(args.result, published, part.kit ?? null);
      const md =
        reading.verdict === "unreadable"
          ? `Couldn't read the result: ${reading.error}\nRun \`${command}\` and pass its JSON unchanged.`
          : [
              `**${reading.verdict === "pass" ? "Pass" : "Fix"}** · behaviour ${reading.behaviour.passed}/${reading.behaviour.total}${reading.unchecked.length ? ` (${reading.unchecked.length} not automated)` : ""}${reading.visual.yours !== null ? ` · visual ${reading.visual.yours.toFixed(2)}${reading.visual.published !== null ? ` (published ${reading.visual.published.toFixed(2)})` : ""}` : ""}`,
              ...reading.fixes.map((f) => `- ${f}`),
              reading.verdict === "pass"
                ? "Matches the published kit. Report the result."
                : `Fix these, then rerun \`${reading.url && !args.url ? verifyCommand(detail.site.slug, part.slug, reading.url) : command}\`.`,
            ].join("\n");
      return ok(md, { command, published, ...reading }, provider.configured);
    }),
  );

  // -------------------------------------------------------------------------------------------
  server.registerTool(
    "get_design_md",
    {
      title: "Get DESIGN.md",
      description:
        "A product's design system as DESIGN.md, generated from its theme and token sources at the pinned commit (not scraped CSS). Covers colour, type scale, spacing, radius, shadow, motion and a component inventory, and every value links to its source line. Use it to map a kit's tokens onto your theme, or to study how a product's system is built.",
      inputSchema: { site: siteSlugSchema.describe("Site slug, e.g. `twenty`.") },
      annotations: { title: "Get DESIGN.md", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const detail = await provider.getSite(args.site);
      if (!detail)
        return provider.configured
          ? fail(`No site \`${args.site}\` on Kesai. Call find_teardown to find products.`)
          : ok(`No site \`${args.site}\`.`, { site: args.site }, false);
      const ref = detail.site.designMd;
      if (!ref)
        return ok(
          `${detail.site.name} has no DESIGN.md yet. Use get_part_dossier's measured values meanwhile.`,
          { site: args.site, designMd: null },
          provider.configured,
        );
      let markdown = ref;
      let source: string | null = null;
      if (!ref.includes("\n")) {
        source = previewAssetUrl(site.previewOrigin, ref);
        if (!source) return fail(`DESIGN.md for ${detail.site.name} has no resolvable location.`);
        const res = await doFetch(source);
        if (!res.ok)
          return fail(`DESIGN.md for ${detail.site.name} failed to load (${res.status}).`);
        markdown = await res.text();
      }
      return ok(markdown, { site: args.site, source, markdown }, provider.configured);
    }),
  );

  // -------------------------------------------------------------------------------------------
  server.registerPrompt(
    "rebuild_like",
    {
      title: "Rebuild a part like a real product's",
      description:
        "Skill: put a part of a real open-source product into your app through Kesai (find → dossier → kit → install → verify).",
      argsSchema: {
        what: z
          .string()
          .min(2)
          .max(200)
          .describe("What to build, e.g. `command menu like Twenty's but lighter`."),
      },
    },
    (args) => ({
      description: "Kesai rebuild-like skill",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `${REBUILD_LIKE_SKILL}\n## Task\n${args.what}\n\nStart with \`find_teardown({ query: ${JSON.stringify(args.what)} })\`.`,
          },
        },
      ],
    }),
  );

  server.registerResource(
    "skill-rebuild-like",
    "kesai://skills/rebuild-like",
    {
      title: "Skill: rebuild-like",
      description: "Step-by-step guide from find_teardown to a verified install.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "text/markdown", text: REBUILD_LIKE_SKILL }],
    }),
  );
}
