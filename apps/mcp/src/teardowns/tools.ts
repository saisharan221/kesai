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
  teardownOf,
} from "../sites.ts";
import { deepLines, measuredByElement, screenReaderView } from "./deep.ts";
import { type Candidate, parseQuery, rank } from "./rank.ts";
import { REBUILD_LIKE_SKILL } from "./skills.ts";
import {
  isSafeUrl,
  readVerifyResult,
  repoVerifyCommand,
  SAFE_URL_HINT,
  specCommand,
  VERIFY_OUTPUT_GUIDE,
} from "./verify.ts";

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
  'Some parts of real products (data tables, filters, charts, command menus, boards, booking calendars) install as working code. References list theirs under `parts`; find_teardown searches all of them. When one fits the screen, call get_build_kit and install it instead of writing it. When the user names one ("a command menu like Twenty\'s"), follow the rebuild_like prompt: find_teardown → get_part_dossier → get_build_kit → install → verify_build until it passes. Never copy code from a copyleft original; use the kit.';

/** Parts open one by one, after a person signs each off: there may be none yet. */
const NO_PARTS =
  "No product parts can be installed yet. For whole screens to study use find_references; for components from open-source libraries use compare_components.";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true } as const;
const partSchema = z
  .string()
  .min(1)
  .max(80)
  .describe(
    "Part as `<screen>/<part>` (from a reference's `parts` or find_teardown), a part slug, or words from its label.",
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
  const detail = teardownOf(await provider.getSite(siteSlug));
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
  // B's contract is adding these; read them when present. A recorded original was transcribed
  // from an earlier run on the product, not run live this time.
  const extra = v as { kitHash?: unknown; original?: { recorded?: unknown } };
  const recorded = extra.original?.recorded === true;
  const kitHash = typeof extra.kitHash === "string" ? extra.kitHash : null;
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
    recorded,
    kitHash,
    line: [
      original ? `Original ${original}${recorded ? " (recorded)" : ""}` : null,
      // Hashes are stored as `kh1:sha256:<hex>`; the first characters of the digest name the build.
      `Kit ${kit}${kitHash ? ` (kit ${(kitHash.split(":").pop() ?? "").slice(0, 8)})` : ""}`,
      visualText,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

/** A registry on this machine (localhost, a .local name): a dev build, not something to install. */
export function isLocalRegistry(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
    return /^(localhost|127(\.\d+){3}|0\.0\.0\.0|::1)$/.test(host) || host.endsWith(".local");
  } catch {
    return false;
  }
}

/** The dossier's verification section: the summary line, then what the kit fixes. */
function verificationLines(v: PartVerification | null | undefined): string[] {
  const sum = verificationSummary(v);
  if (!sum) return ["Not verified yet: no published verification run for this part."];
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
        "Searches the working parts of real products you can install: data tables, filters, charts, command menus, boards, booking calendars. Call it when a screen needs one that no reference lists under `parts`, before writing it yourself, or when the user names one, e.g. \"command menu like Twenty's but lighter\". Each result has its install command, licence, verification and the reasons it ranked. Next: get_build_kit with the result's `site` and `part` for the wiring; get_part_dossier when you need its states, measurements or keyboard behaviour.",
      inputSchema: {
        query: z.string().min(2).max(200).describe("What to build, in the user's words."),
        componentType: z
          .string()
          .min(1)
          .max(64)
          .optional()
          .describe("Only parts of this type, e.g. `command-menu`, `dialog`."),
        limit: z.number().int().min(1).max(10).default(5),
      },
      annotations: { title: "Find a teardown part", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      // Every product is known by name; only those with an open part are worth loading.
      const [all, open] = await Promise.all([
        provider.listSites(),
        provider.listSites("teardowns"),
      ]);
      const details = (await Promise.all(open.map((s) => provider.getSite(s.slug)))).filter(
        (d): d is SiteDetailRecord => d !== null,
      );
      const candidates: Candidate[] = details.flatMap((d) =>
        d.parts.filter((part) => !partIsLegacy(part)).map((part) => ({ site: d.site, part })),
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
        kit: r.part.kit
          ? {
              kind: r.part.kit.kind,
              licence: r.part.kit.licence,
              installCmd: isLocalRegistry(r.part.kit.registryUrl) ? null : r.part.kit.installCmd,
            }
          : null,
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
      if (!candidates.length) {
        return ok(
          NO_PARTS,
          { query: args.query, intent: intentOut, results: [] },
          provider.configured,
        );
      }
      if (!results.length) {
        const types = [...new Set(candidates.map((c) => c.part.componentType))];
        return ok(
          `No product part matches "${args.query}"${type ? ` of type \`${type}\`` : ""}. Types with parts so far: ${types.map((t) => `\`${t}\``).join(", ")}. For other types use compare_components.`,
          { query: args.query, intent: intentOut, results: [] },
          provider.configured,
        );
      }
      const md = [
        `Teardown parts for "${args.query}":`,
        ...results.map(
          (r, i) =>
            `${i + 1}. **${r.product}: ${r.label}** (\`site: "${r.site}", part: "${r.part}"\`) · ${r.licence.original ?? "no licence"} → ${r.licence.defaultRoute}${r.kit ? ` · kit: ${r.kit.kind}` : " · no kit yet"}${r.verification ? ` · ${r.verification.line}` : ""}${r.summary ? `\n   ${r.summary}` : ""}${r.kit?.installCmd ? `\n   Install: \`${r.kit.installCmd}\`` : ""}\n   Why: ${r.why.join("; ")}`,
        ),
        "",
        "Next: get_build_kit with the chosen `site` and `part`, before you wire it. get_part_dossier has its states, measurements and keyboard behaviour.",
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
        "Everything Kesai knows about one part, so you can build it without reading the original's code. Covers: source at the pinned commit, captured states with image URLs, keyboard and axe results, measured values (size, type, spacing, radius, palette; per element with the source line and token they come from), motion timings, keyboard recordings, the screen-reader transcript (what is spoken after each key, silent keys called out), closest installable components with what each lacks, and the licence verdict. Call it when you adapt or rebuild a part, or need its states, measurements or keyboard behaviour; installing one as it is needs only get_build_kit.",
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
        deep: part.deep
          ? {
              capturedAt: part.deep.capturedAt ?? null,
              checkedAt: part.deep.measured?.checkedAt ?? null,
              measured: measuredByElement(part.deep),
              motion: part.deep.measured?.motion ?? [],
              recordings: (part.deep.recordings ?? []).map((r) => ({
                ...r,
                url: previewAssetUrl(site.previewOrigin, r.file),
                frames: r.frames.map((f) => previewAssetUrl(site.previewOrigin, f)),
              })),
            }
          : null,
        screenReader: screenReaderView(part.a11y),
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
        ...deepLines(part.deep, part.a11y, (key) => previewAssetUrl(site.previewOrigin, key)),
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
        "The installable kit for a part: kind (extracted or clean-room rebuild), its licence and what that means for a closed-source app, the install command, files, the original's failures it fixes, and the credit to keep. For a copyleft original, says why the default is a rebuild. Takes the `site` and `part` a reference or find_teardown gave you. Then run `installCmd`, wire it and call verify_build.",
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
      const local = isLocalRegistry(kit.registryUrl);
      const spec = specCommand(kit.files);
      const data = {
        site: detail.site.slug,
        part: ref(part),
        installable: !local,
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
        next:
          spec ?? `From a Kesai repo checkout: ${repoVerifyCommand(detail.site.slug, part.slug)}`,
        spec,
      };
      const md = [
        `**${detail.site.name}: ${part.label}** · ${kit.kind === "rebuild" ? "clean-room rebuild" : "extracted"} · ${kit.licence}`,
        meaning,
        "",
        local
          ? `Not published: the registry is a local dev build (${kit.registryUrl}), so this command works only on the machine serving it.`
          : null,
        local
          ? "Local dev install (only where that registry runs):"
          : "Install (in the project root; needs components.json, else run `npx shadcn init` first):",
        "```sh",
        kit.installCmd,
        "```",
        kit.files.length ? `Files: ${kit.files.map((f) => `\`${f}\``).join(", ")}` : null,
        `Wire: ${wiring}`,
        `Theme: ${theme}`,
        spec ? `Ships a portable behaviour spec: \`${spec}\`` : null,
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
          ? `Published verification: ${verificationSummary(part.verification)?.line} (checked ${part.verification.checkedAt.slice(0, 10)}).`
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
        "Checks that the part you installed behaves like the published kit. Call it without `result` to get the command to run against your dev server: the behaviour spec the kit installs (`tests/<part>.kesai.spec.ts`, run with Playwright). Then call it again with the command's output as `result`. It compares that with the published verification and lists what to fix. Repeat until the verdict is pass. The spec checks behaviour only; the visual score needs the verifier from a Kesai repo checkout.",
      inputSchema: {
        site: siteSlugSchema.describe("Site slug, e.g. `twenty`."),
        part: partSchema,
        url: z
          .string()
          .max(300)
          .refine(isSafeUrl, `Expected ${SAFE_URL_HINT}.`)
          .optional()
          .describe("Where the part renders in your app, e.g. `http://localhost:5173/demo`."),
        result: z
          .string()
          .min(2)
          .max(60_000)
          .optional()
          .describe(
            "The output unchanged: the spec's Playwright JSON report, or the repo verifier's JSON.",
          ),
      },
      annotations: { title: "Verify your build", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const found = await locate(provider, args.site, args.part);
      if (typeof found === "string")
        return provider.configured ? fail(found) : ok(found, { site: args.site }, false);
      const { detail, part } = found;
      const files = part.kit?.files ?? [];
      const spec = specCommand(files, args.url);
      const repoCommand = repoVerifyCommand(detail.site.slug, part.slug, args.url);
      // @kesai/verify is unpublished: the spec is the command that works outside the repo.
      const command = spec ?? repoCommand;
      const published = part.verification ?? null;
      const publishedSum = verificationSummary(published);
      const publishedLine = publishedSum
        ? `Published: ${publishedSum.line} (checked ${publishedSum.checkedAt.slice(0, 10)}${publishedSum.recorded ? "; the original's result is recorded, not rerun" : ""}).`
        : "No published verification yet: your result is read against a 0.9 visual floor and all-pass behaviour.";
      if (!args.result) {
        const md = [
          spec
            ? "Run the kit's behaviour spec (it installs with the kit) with your dev server up:"
            : "This part's kit ships no behaviour spec. The verifier runs from a Kesai repo checkout:",
          "```sh",
          command,
          "```",
          spec ? `Visual score, from a Kesai repo checkout only: \`${repoCommand}\`` : null,
          ...VERIFY_OUTPUT_GUIDE.map((l) => `- ${l}`),
          publishedLine,
        ]
          .filter((l) => l !== null)
          .join("\n");
        return ok(
          md,
          {
            command,
            spec,
            repoCommand,
            howToRead: VERIFY_OUTPUT_GUIDE,
            published,
            publishedSummary: publishedSum,
          },
          provider.configured,
        );
      }
      const reading = readVerifyResult(args.result, published, part.kit ?? null);
      const rerunUrl = args.url ?? reading.url;
      const rerun =
        reading.source === "verifier" || !spec
          ? repoVerifyCommand(detail.site.slug, part.slug, rerunUrl)
          : (specCommand(files, rerunUrl) ?? command);
      const match =
        reading.verdict !== "pass" ? "none" : reading.visualRun ? "full" : "behaviour-only";
      const md =
        reading.verdict === "unreadable"
          ? `Couldn't read the result: ${reading.error}\nRun \`${command}\` and pass its output unchanged.`
          : [
              `**${match === "full" ? "Pass" : match === "behaviour-only" ? "Pass (behaviour only, visual not run)" : "Fix"}** · behaviour ${reading.behaviour.passed}/${reading.behaviour.total}${reading.unchecked.length ? ` (${reading.unchecked.length} not automated)` : ""}${reading.visual.yours !== null ? ` · visual ${reading.visual.yours.toFixed(2)}${reading.visual.published !== null ? ` (published ${reading.visual.published.toFixed(2)})` : ""}` : " · visual not run"}`,
              ...reading.fixes.map((f) => `- ${f}`),
              match === "full"
                ? "Matches the published kit in behaviour and visual score. Report the result."
                : match === "behaviour-only"
                  ? `Behaviour matches the published kit. The visual comparison didn't run, so this isn't a full match: report it as behaviour only. The visual score comes from a Kesai repo checkout: \`${repoVerifyCommand(detail.site.slug, part.slug, rerunUrl)}\`.`
                  : `Fix these, then rerun \`${rerun}\`.`,
              publishedSum ? publishedLine : null,
            ]
              .filter((l) => l !== null)
              .join("\n");
      return ok(md, { command, repoCommand, published, match, ...reading }, provider.configured);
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
      const detail = teardownOf(await provider.getSite(args.site));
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
