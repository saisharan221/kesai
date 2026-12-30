// Markdown views of the playbook. The default ("start") view is what an agent needs before
// building one screen, kept around ~1.5k tokens; everything else is one `section` away.

import {
  AGGRESSIVENESS_GUIDE,
  AGGRESSIVENESS_LEVELS,
  type Aggressiveness,
  CALIBRATION,
  CONTEXT_RULES,
  DIALS,
  ELEMENT_PATTERNS,
  MODE_GUIDE,
  type Mode,
  PATTERN_GUIDES,
  PATTERNS,
  type Pattern,
  PLAYBOOK_VERSION,
  PRINCIPLES,
  SELF_CHECK,
  TELLS,
  type Tell,
  WORKFLOW,
} from "@cc/core/design-playbook";
import { UX_RULES, uxRulesForPattern } from "@cc/core/ux-rules";
import { AUDIT_SCRIPT } from "./audit.ts";
import { checkCatalogue } from "./checks.ts";

export const SECTIONS = [
  "start",
  "tells",
  "patterns",
  "ux",
  "checks",
  "audit",
  "calibration",
  "full",
] as const;
export type Section = (typeof SECTIONS)[number];

export interface PlaybookArgs {
  pattern?: Pattern;
  mode?: Mode;
  section?: Section;
  auditUrl: string;
  /** Public URL of the zero-install CLI runner (`GET /design/run.mjs`). */
  runnerUrl?: string;
  /** Public URL of the audit upload endpoint (`POST /design/audits`). */
  uploadUrl?: string;
  /** Scoped short-lived upload token (`kdu_...`) for POST /design/audits. */
  uploadToken?: string;
  /** True when the caller is unauthenticated on a Clerk-configured server (use inline `audits`, not `--upload`). */
  anonymousMode?: boolean;
  /** The user's style direction ("soft, very rounded, calm"), when they gave one. */
  direction?: string;
  /** How aggressively to refactor/de-slop the UI (`subtle` | `bold` [default] | `overhaul`). */
  aggressiveness?: Aggressiveness;
}

const tellLine = (t: Tell) =>
  `- **${t.name}** (\`${t.id}\`, ${t.scope}) — ${t.looks} Instead: ${t.instead}${t.unless ? ` OK when: ${t.unless}` : ""}`;

const tellFull = (t: Tell) =>
  [
    `### ${t.name} (\`${t.id}\`, ${t.scope})`,
    `- Looks like: ${t.looks}`,
    `- Why it reads as generated: ${t.why}`,
    `- Instead: ${t.instead}`,
    t.unless ? `- OK when: ${t.unless}` : null,
    `- Measured by: ${t.checks.length ? t.checks.map((c) => `\`${c}\``).join(", ") : "screenshot review"}`,
  ]
    .filter(Boolean)
    .join("\n");

function workflow(): string {
  return WORKFLOW.map(
    (s, i) => `${i + 1}. **${s.title}** — ${s.do.join(" ")} _Output: ${s.output}_`,
  ).join("\n");
}

function dials(): string {
  return DIALS.map(
    (d) => `- **${d.id}**: ${d.values.map((v) => `\`${v}\` ${d.guide[v]}`).join(" · ")}`,
  ).join("\n");
}

function patternSection(p: Pattern, compact = false): string {
  const g = PATTERN_GUIDES[p];
  const avoid = g.avoid
    .map((id) => TELLS.find((t) => t.id === id))
    .filter((t): t is Tell => !!t)
    .map((t) => `\`${t.id}\` ${t.name.toLowerCase()}`)
    .join(", ");
  const ux = uxRulesForPattern(p, false);
  return [
    `## Pattern: ${p}`,
    `Job: ${g.job}`,
    `Keep: ${g.keep} Your Character decision works inside this structure, never replaces it.`,
    ...g.structure.map((s) => `- ${s}`),
    ...(ux.length && !compact
      ? [
          "UX interaction rules:",
          ...ux.map((u) => `- **${u.title}**: ${u.rule} _(Avoid: ${u.avoid})_`),
        ]
      : []),
    `Watch for: ${avoid}.`,
    `States to render: ${g.states.join(", ")}.`,
    `References: \`find_references({ pattern: "${g.refs.pattern ?? p}", mode: "${g.refs.mode}"${g.refs.density ? `, density: "${g.refs.density}"` : ""} })\`. Components to compare: ${g.components.map((c) => `\`${c}\``).join(", ")}.`,
  ].join("\n");
}

function uxSection(pattern?: Pattern): string {
  const rules = pattern ? uxRulesForPattern(pattern, true) : UX_RULES;
  return [
    pattern ? `## UX interaction rules (${pattern} + global)` : "## UX interaction rules",
    "Visual polish fails if interaction mechanics feel sloppy. Implement these behaviors alongside visual specs:",
    ...rules.map(
      (r) => `- **${r.title}** (\`${r.scope}\`): ${r.rule} Why: ${r.why} Avoid: ${r.avoid}`,
    ),
  ].join("\n");
}

function elementPatterns(): string {
  return [
    "## Element patterns",
    ...ELEMENT_PATTERNS.map(
      (e) =>
        `- **${e.name}** (\`${e.id}\`): ${e.use} ${e.rules.join(" ")} Checked by ${e.checks.map((c) => `\`${c}\``).join(", ")}.${e.example ? `\n  - Do: ${e.example.do}\n  - Don't: ${e.example.dont}` : ""}`,
    ),
  ].join("\n");
}

function modeSection(m: Mode): string {
  return [`## Mode: ${m}`, ...MODE_GUIDE[m].map((s) => `- ${s}`)].join("\n");
}

function deriveSiblingUrl(auditUrl: string, pathname: string): string {
  try {
    return new URL(pathname, auditUrl).toString();
  } catch {
    return `https://mcp.kesai.dev${pathname}`;
  }
}

function buildAuditRunCmd(
  url: string,
  runnerUrl?: string,
  uploadToken?: string,
  anonymousMode?: boolean,
): string {
  const runner = runnerUrl ?? deriveSiblingUrl(url, "/design/run.mjs");
  if (anonymousMode && !uploadToken) {
    return `curl -fsSL ${runner} | node - http://localhost:5173 --theme both --json`;
  }
  return uploadToken
    ? `curl -fsSL ${runner} | node - http://localhost:5173 --theme both --upload --token ${uploadToken}`
    : `curl -fsSL ${runner} | node - http://localhost:5173 --theme both --upload`;
}

function quickStartBlock(
  pattern: Pattern | undefined,
  url: string,
  runnerUrl?: string,
  uploadToken?: string,
  anonymousMode?: boolean,
): string {
  const useInline = Boolean(anonymousMode && !uploadToken);
  const runCmd = buildAuditRunCmd(url, runnerUrl, uploadToken, anonymousMode);
  const checkCall = useInline
    ? pattern
      ? `check_design({ audits, pattern: "${pattern}" })`
      : "check_design({ audits })"
    : pattern
      ? `check_design({ auditIds, pattern: "${pattern}" })`
      : "check_design({ auditIds })";
  return [
    "## Quick start",
    "1. Audit rendered page:",
    "```bash",
    runCmd,
    "```",
    ...(uploadToken
      ? [
          `Scoped upload token (valid 8h for POST /design/audits only — works inside OAuth MCP clients and cross-origin browser tabs via \`Authorization: Bearer ${uploadToken}\`).`,
        ]
      : useInline
        ? [
            "Zero-auth mode: pass the runner's compact JSON strings inline to `check_design` (no sign-in needed). Sign in via OAuth 2.1 to unlock hosted `--upload` (`auditIds`) and server-side `sessionId`.",
          ]
        : []),
    useInline
      ? `2. Verify now: \`${checkCall}\` (baseline first, then re-run with updated \`audits\` until pass).`
      : `2. Verify now: \`${checkCall}\` (baseline first, then iterate with \`{ sessionId, auditIds }\` until pass).`,
  ].join("\n");
}

function auditSection(
  url: string,
  inline: boolean,
  runnerUrl?: string,
  uploadUrl?: string,
  uploadToken?: string,
  anonymousMode?: boolean,
): string {
  const upload = uploadUrl ?? deriveSiblingUrl(url, "/design/audits");
  const useInline = Boolean(anonymousMode && !uploadToken);
  const runCmd = buildAuditRunCmd(url, runnerUrl, uploadToken, anonymousMode);
  const lines = [
    "## Audit script",
    ...(inline
      ? [
          useInline
            ? "Local CLI runner (`npx @kesai/audit` or hosted runner → inline `audits` JSON strings, no sign-in needed):"
            : "Zero-token upload (`npx @kesai/audit` or hosted runner → compact `auditIds`):",
          "```bash",
          runCmd,
          "```",
          ...(uploadToken
            ? [
                `Scoped upload token (valid 8h for POST /design/audits only — works inside OAuth MCP clients without KESAI_TOKEN and cross-origin from audited browser tabs via \`Authorization: Bearer ${uploadToken}\`).`,
              ]
            : useInline
              ? [
                  `Signed-in callers also get an 8h \`kdu_...\` token for hosted \`POST ${upload}\` uploads (\`--upload --token <kdu_...>\`).`,
                ]
              : []),
        ]
      : []),
    useInline
      ? `Or fetch ${url} in Playwright and pass \`audits\` inline to \`check_design\` (sign in via OAuth 2.1 to use hosted \`POST ${upload}\`):`
      : `Or fetch ${url} in Playwright (POST \`{ audits }\` to \`${upload}\` or pass \`audits\` inline):`,
    "```js",
    `const script = await (await fetch("${url}")).text();`,
    "const consoleErrors = []; // before page.goto",
    "page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));",
    "page.on('pageerror', (e) => consoleErrors.push(String(e)));",
    "for (const [w, h] of [[1440, 900], [820, 1180], [390, 844]]) for (const scheme of ['light', 'dark']) {",
    "  await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ colorScheme: scheme });",
    "  audits.push(await page.evaluate(script));",
    "}",
    "```",
    useInline
      ? "Call `check_design({ audits, console: consoleErrors.slice(0, 10), pattern, mode, dials, specs, references, states, decisions })`."
      : "Call `check_design({ auditIds, console: consoleErrors.slice(0, 10), pattern, mode, dials, specs, references, states, decisions })`. Later rounds: pass `{ sessionId, auditIds }`.",
  ];
  if (inline) lines.push("", "Inline copy:", "```js", AUDIT_SCRIPT, "```");
  return lines.join("\n");
}

function checksSection(): string {
  return [
    "## check_design checks",
    ...checkCatalogue().map((c) => `- \`${c.id}\` ${c.title}: ${c.measures}`),
  ].join("\n");
}

export function renderPlaybook(args: PlaybookArgs): string {
  const section = args.section ?? "start";
  const mode = args.mode ?? (args.pattern ? PATTERN_GUIDES[args.pattern].refs.mode : undefined);
  const head = `# Kesai design playbook ${PLAYBOOK_VERSION}`;

  if (section === "tells")
    return [
      head,
      "## Tells (patterns that read as generated)",
      "A pattern is slop when it appears by reflex, regardless of the product. Universal tells are wrong almost everywhere; context tells depend on the screen.",
      ...TELLS.map(tellFull),
      "## Context rules",
      ...CONTEXT_RULES.map((r) => `- ${r}`),
    ].join("\n\n");
  if (section === "patterns") {
    if (args.pattern) {
      return [
        head,
        patternSection(args.pattern),
        `Other patterns: ${PATTERNS.filter((p) => p !== args.pattern).join(", ")}. Omit \`pattern\` to list all.`,
      ].join("\n\n");
    }
    return [head, ...PATTERNS.map((p) => patternSection(p)), elementPatterns()].join("\n\n");
  }
  if (section === "ux") return [head, uxSection(args.pattern)].join("\n\n");
  if (section === "checks") return [head, checksSection()].join("\n\n");
  if (section === "audit")
    return [
      head,
      auditSection(
        args.auditUrl,
        true,
        args.runnerUrl,
        args.uploadUrl,
        args.uploadToken,
        args.anonymousMode,
      ),
    ].join("\n\n");
  if (section === "calibration")
    return [
      head,
      aggressivenessBlock(args.aggressiveness ?? "bold"),
      "## Calibration cases (judge, including what NOT to change)",
      ...CALIBRATION.map((c) => `- **${c.id}**: ${c.case}\n  Expected: ${c.expect}`),
    ].join("\n\n");

  const full = section === "full";
  const direction = args.direction?.replace(/\s+/g, " ").trim().slice(0, 120);
  const aggressiveness: Aggressiveness = args.aggressiveness ?? "bold";
  const relevant = args.pattern
    ? PATTERN_GUIDES[args.pattern].avoid
        .map((id) => TELLS.find((t) => t.id === id))
        .filter((t): t is Tell => !!t)
    : TELLS.filter((t) => t.scope === "universal");
  const block = (title: string, lines: string[]) => [`## ${title}`, ...lines].join("\n");
  return [
    head,
    "Follow every step in order; don't skip references, states or the check. Steps 1–3 come before any UI code.",
    quickStartBlock(
      args.pattern,
      args.auditUrl,
      args.runnerUrl,
      args.uploadToken,
      args.anonymousMode,
    ),
    aggressivenessBlock(aggressiveness),
    direction ? directionBlock(direction) : null,
    block(
      "Principles",
      PRINCIPLES.map((p) => `- ${p}`),
    ),
    block("Workflow", [workflow()]),
    block("Dials (set from the brief; never leave on default)", [dials()]),
    mode ? modeSection(mode) : modesBoth(),
    args.pattern
      ? patternSection(args.pattern, !full)
      : `## Patterns\nCall again with \`pattern\` for one of: ${PATTERNS.join(", ")}.`,
    full
      ? elementPatterns()
      : `Element patterns (${ELEMENT_PATTERNS.length}, from disclosures to evidence tables): \`section: "patterns"\`.`,
    full
      ? block("Tells", [
          ...TELLS.map(tellLine),
          "",
          "Context rules:",
          ...CONTEXT_RULES.map((r) => `- ${r}`),
        ])
      : block(args.pattern ? `Tells to avoid on a ${args.pattern}` : "Universal tells", [
          ...relevant.map(tellShort),
          `Full catalogue (${TELLS.length} tells with why/instead, context rules): \`section: "tells"\`.`,
        ]),
    block(
      "Self-check before you report",
      SELF_CHECK.map((q) => `- ${q}`),
    ),
    auditSection(
      args.auditUrl,
      false,
      args.runnerUrl,
      args.uploadUrl,
      args.uploadToken,
      args.anonymousMode,
    ),
    full ? uxSection(args.pattern) : null,
    full
      ? checksSection()
      : 'More: `section: "ux"` (UX rules), `section: "checks"` (check list), `section: "calibration"` (judgment cases).',
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Refactor aggressiveness rules (`subtle` | `bold` | `overhaul`). */
const aggressivenessBlock = (level: Aggressiveness) => {
  const g = AGGRESSIVENESS_GUIDE[level];
  const others = AGGRESSIVENESS_LEVELS.filter((l) => l !== level)
    .map((l) => `\`${l}\``)
    .join(", ");
  return [
    `## Refactor aggressiveness: ${g.label}`,
    g.structuralBar,
    ...g.rules.map((r) => `- ${r}`),
    `Other levels via \`aggressiveness\`: ${others}.`,
  ].join("\n");
};

/** The user's direction decides the style; references and the rules still apply. */
const directionBlock = (d: string) =>
  [
    "## Direction (from the user)",
    `"${d}". Commit to it cohesively across shape, type, density and colour: it sets the dials and \`specs.shape\` (with \`from\`: the direction). References still supply mechanisms, and every anti-slop rule still applies.`,
  ].join("\n");

const tellShort = (t: Tell) => {
  const checks = t.checks.filter((c) => c !== t.id);
  return `- \`${t.id}\`${checks.length ? ` (${checks.join(",")})` : ""} ${t.name}: ${t.instead}${t.unless ? ` (OK when: ${t.unless})` : ""}`;
};

function modesBoth(): string {
  return [
    "## Modes",
    `- **platform**: ${MODE_GUIDE.platform[0]}`,
    `- **website**: ${MODE_GUIDE.website[0]}`,
  ].join("\n");
}
