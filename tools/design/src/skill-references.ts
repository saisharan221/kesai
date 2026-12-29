/**
 * Generates the Agent Skill reference files (`skills/kesai/references/*.md`) from the same
 * playbook source the MCP server and kesai.dev/design/tells use, so the skill never drifts, the copy
 * of SKILL.md that kesai.dev serves to agents (`apps/web/src/content/skill.json`), and the whole
 * skill as kesai.dev/skill shows it (`skill-files.json`).
 *
 *   bun --filter @cc/design-tool skill:build   # write files
 *   bun --filter @cc/design-tool skill:check   # fail if they are stale (CI)
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { TELLS, type Tell, WORKFLOW } from "@cc/core/design-playbook";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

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

/** SKILL.md as kesai.dev serves it: on its own, so links to its other files go to GitHub. */
export function renderSkillJson(markdown: string): string {
  const field = (name: string) => markdown.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1] ?? "";
  const skill = {
    name: field("name"),
    description: field("description"),
    markdown: markdown.replaceAll(
      "](references/",
      "](https://github.com/saisharan221/kesai/blob/main/skills/kesai/references/",
    ),
  };
  if (!skill.name || !skill.description) throw new Error("SKILL.md needs a name and a description");
  return `${JSON.stringify(skill, null, 2)}\n`;
}

/** Every file of the skill, in the order SKILL.md sends an agent to them. */
export function renderSkillFiles(markdown: string): string {
  const files = [
    { path: "SKILL.md", text: markdown },
    { path: "references/workflow.md", text: renderWorkflow() },
    { path: "references/tells.md", text: renderTells() },
  ];
  return `${JSON.stringify(files, null, 2)}\n`;
}

async function main() {
  const check = process.argv.includes("--check");
  const stale: string[] = [];
  const files = Object.entries(SKILL_REFERENCE_FILES).map(([name, render]) => ({
    name: `skills/kesai/references/${name}`,
    next: render(),
  }));
  const skill = await readFile(resolve(ROOT, "skills/kesai/SKILL.md"), "utf8");
  files.push(
    { name: "apps/web/src/content/skill.json", next: renderSkillJson(skill) },
    { name: "apps/web/src/content/skill-files.json", next: renderSkillFiles(skill) },
  );
  for (const { name, next } of files) {
    const path = resolve(ROOT, name);
    if (check) {
      const current = await readFile(path, "utf8").catch(() => "");
      if (current !== next) stale.push(name);
    } else {
      await writeFile(path, next);
      console.log(`wrote ${name}`);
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
