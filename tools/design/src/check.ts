// CLI: render a page, audit it and score it with check_design's own logic.
//   bun run check <file|url> [--pattern dashboard] [--mode platform] [--specs specs.json]
//                 [--themes light,dark] [--viewports desktop,phone] [--json] [--shots dir]
//                 [--state empty --state error] [--ref "Stripe invoices"] [--decision "a → b → c"]
//                 [--exception "card-row: reason"] [--primary "New invoice"]
//                 [--theme-key cc:theme]   (theme chosen from localStorage instead of the OS setting;
//                                           without it, both-theme runs detect the switch themselves)
//   bun run check <url> <url> …           several pages: each scored, and their claims compared
//   --ui-tokens   Kesai's own UI: the @cc/ui type and spacing scales, the 13px floor, house rules
//   --floor 12    a project's own text floor (recorded in the output)
// Exit code 1 when any check fails, so it can gate a PR.
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  type CheckInput,
  checkDesign,
  renderCheckResult,
} from "../../../apps/mcp/src/design/checks.ts";
import { SPACING_SCALE_PX, TYPE_SCALE_PX } from "../../../packages/ui/src/tokens.ts";
import {
  type Capture,
  capture,
  SWEEP,
  type Theme,
  ThemeSwitchError,
  type ViewportName,
} from "./render.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    pattern: { type: "string" },
    mode: { type: "string" },
    specs: { type: "string" },
    themes: { type: "string", default: "light" },
    viewports: { type: "string", default: "desktop,tablet,phone" },
    exception: { type: "string", multiple: true },
    state: { type: "string", multiple: true },
    ref: { type: "string", multiple: true },
    decision: { type: "string", multiple: true },
    primary: { type: "string" },
    json: { type: "boolean", default: false },
    shots: { type: "string" },
    "theme-key": { type: "string" },
    "full-page": { type: "boolean", default: false },
    /** Audit an existing page: the design-process inputs don't withhold a pass. */
    page: { type: "boolean", default: false },
    /** The quality matrix: 1440/1024/768/390 × light/dark, the screenshot probe, reduced motion. */
    matrix: { type: "boolean", default: false },
    probe: { type: "boolean", default: false },
    /** Read the declared type and spacing scales from @cc/ui's tokens (Kesai's own pages). */
    "ui-tokens": { type: "boolean", default: false },
    floor: { type: "string" },
  },
});

function specsFrom(file: string | undefined, uiTokens: boolean | undefined): CheckInput["specs"] {
  const specs = file ? JSON.parse(readFileSync(file, "utf8")) : undefined;
  if (!uiTokens) return specs;
  return {
    ...specs,
    typeSizes: specs?.typeSizes ?? [...TYPE_SCALE_PX],
    spacing: specs?.spacing ?? [...SPACING_SCALE_PX],
  };
}

if (!positionals.length) {
  console.error(
    "usage: bun run check <file|url> [<url> …] [--pattern p] [--mode platform|website] [--json]",
  );
  process.exit(2);
}
const caps: Capture[] = [];
for (const [i, target] of positionals.entries()) {
  try {
    caps.push(
      ...(await capture(target, {
        viewports: values.matrix ? SWEEP : (values.viewports?.split(",") as ViewportName[]),
        themes: values.matrix ? ["light", "dark"] : (values.themes?.split(",") as Theme[]),
        screenshotDir: values.shots,
        name: positionals.length > 1 ? `check-${i + 1}` : "check",
        themeKey: values["theme-key"],
        fullPage: values["full-page"],
        probe: values.matrix || values.probe,
        reducedMotion: values.matrix,
      })),
    );
  } catch (e) {
    // A theme pass that can't switch is a broken run, not a design verdict.
    if (e instanceof ThemeSwitchError) {
      console.error(`error: ${e.message}`);
      process.exit(2);
    }
    throw e;
  }
}
const via = caps.find((c) => c.themeVia && c.themeVia.kind !== "media")?.themeVia;
if (via && !values.json)
  console.log(
    `Theme switched via ${via.kind === "storage" ? `storage key ${via.key}` : via.kind === "attribute" ? `[${via.name}]` : ".dark class"}.`,
  );
const input: CheckInput = {
  audits: caps.map((c) => c.audit),
  console: [...new Set(caps.flatMap((c) => c.console))].slice(0, 10),
  pattern: values.pattern as CheckInput["pattern"],
  mode: values.mode as CheckInput["mode"],
  specs: specsFrom(values.specs, values["ui-tokens"]),
  house: values["ui-tokens"],
  textFloorPx: values.floor ? Number(values.floor) : undefined,
  review: values.page ? "page" : undefined,
  exceptions: values.exception,
  primaryAction: values.primary,
  states: values.state,
  references: values.ref,
  decisions: values.decision,
  dials: values.matrix || values.themes?.includes("dark") ? { theme: "both" } : undefined,
};
const result = checkDesign(input);
console.log(values.json ? JSON.stringify(result, null, 2) : renderCheckResult(result));
process.exit(result.summary.exitCode);
