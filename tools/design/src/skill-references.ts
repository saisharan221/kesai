/**
 * Generates the Agent Skill reference files (`skills/kesai/references/*.md`) from the same
 * playbook source the MCP server and kesai.dev/design/tells use, so the skill never drifts.
 *
 *   bun --filter @cc/design-tool skill:build   # write files
 *   bun --filter @cc/design-tool skill:check   # fail if they are stale (CI)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { TELLS, type Tell, WORKFLOW } from "@cc/core/design-playbook";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const SKILL_REFERENCES_DIR = resolve(ROOT, "skills/kesai/references");

const HEADER =
  "<!-- Generated from packages/core/src/design-playbook.ts by `bun --filter @cc/design-tool skill:build`. Do not edit by hand. -->";

const GROUP_TITLES: Record<Tell["group"], string> = {
  text: "Text and copy",
  marks: "Marks and decoration",
  structure: "Structure and layout",
  effects: "Effects",
  template: "Templates",
  "type-colour": "Type and colour",
  motion: "Motion",
};

export function renderTells(): string {
  const lines = [
    HEADER,
    "",
    `# ${TELLS.length} tells of AI-generated UI`,
    "",
    "Each tell: what it looks like, the fix, and when it is fine. Live examples of every tell next to its fix: https://kesai.dev/design/tells. With the Kesai MCP connected, `check_design` measures the ones that list a check id; judge the rest on a screenshot.",
    "",
  ];
  const groups = [...new Set(TELLS.map((t) => t.group))];
  for (const group of groups) {
    lines.push(`## ${GROUP_TITLES[group]}`, "");
    for (const tell of TELLS.filter((t) => t.group === group)) {
      lines.push(`### ${tell.name}`, "");
      lines.push(`- **Looks like:** ${tell.looks}`);
      lines.push(`- **Why it reads as generated:** ${tell.why}`);
      lines.push(`- **Instead:** ${tell.instead}`);
      if (tell.unless) lines.push(`- **Fine when:** ${tell.unless}`);
      lines.push(
        `- **Measured by:** ${tell.checks.length ? tell.checks.map((c) => `\`${c}\``).join(", ") : "screenshot review"}`,
      );
      lines.push("");
    }
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

export function renderWorkflow(): string {
  const lines = [
    HEADER,
    "",
    "# The Kesai design workflow",
    "",
    "The full loop `get_design_playbook` returns over MCP, step by step. Tool names refer to the Kesai MCP server (`https://mcp.kesai.dev/mcp`).",
    "",
  ];
  WORKFLOW.forEach((step, i) => {
    lines.push(`## ${i + 1}. ${step.title}`, "");
    for (const item of step.do) lines.push(`- ${item}`);
    lines.push("", `**Output:** ${step.output}`, "");
  });
  return `${lines.join("\n").trimEnd()}\n`;
}

export const SKILL_REFERENCE_FILES: Record<string, () => string> = {
  "tells.md": renderTells,
  "workflow.md": renderWorkflow,
};

async function main() {
  const check = process.argv.includes("--check");
  const stale: string[] = [];
  for (const [name, render] of Object.entries(SKILL_REFERENCE_FILES)) {
    const path = resolve(SKILL_REFERENCES_DIR, name);
    const next = render();
    if (check) {
      const current = await readFile(path, "utf8").catch(() => "");
      if (current !== next) stale.push(name);
    } else {
      await writeFile(path, next);
      console.log(`wrote skills/kesai/references/${name}`);
    }
  }
  if (stale.length) {
    console.error(
      `Stale skill references: ${stale.join(", ")}. Run \`bun --filter @cc/design-tool skill:build\`.`,
    );
    process.exit(1);
  }
}

if (import.meta.main) await main();
