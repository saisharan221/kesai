// The one decision this page leaves open: only the skill, or the skill with the MCP server. What each
// brings, line by line, and under each column the way to add it.
import { CHECK_COUNT, TELLS } from "@cc/core/design-playbook";
import { button, Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { useId } from "react";
import { mcpClients } from "../../lib/mcp-clients.ts";
import { POSTHOG_ENABLED } from "../../lib/posthog.ts";
import { site } from "../../lib/site.ts";
import { track } from "../../lib/track.ts";
import { useCopied } from "../mcp-ui.ts";
import { useSkillCommand } from "./Command.tsx";

const both = mcpClients(site.MCP_URL, {
  siteUrl: site.SITE_URL,
  githubRepo: site.GITHUB_REPO,
}).prompt;

type Row = { label: string; skill: boolean | string; server: boolean | string };

function rows(parts: number): readonly Row[] {
  return [
    { label: "The method, from brief to report", skill: true, server: true },
    { label: `${TELLS.length} signs of AI slop, each with its fix`, skill: true, server: true },
    { label: "Real product screens, with their measurements", skill: false, server: true },
    ...(parts > 0
      ? [{ label: "Working parts of those products to install", skill: false, server: true }]
      : []),
    { label: "Components compared by size and licence", skill: false, server: true },
    { label: `${CHECK_COUNT} checks on the finished page`, skill: false, server: true },
    { label: "Account", skill: "None", server: "One free sign-in" },
  ];
}

export function Choice({ parts }: { parts: number }) {
  const uid = useId();
  const posthog = usePostHog();
  const skill = useSkillCommand();
  const { copied, copy } = useCopied();
  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section">
      <div className="page-split">
        <h2 id={`${uid}-title`} className="page-heading">
          On its own, or with the server
        </h2>
        <p className="page-lede">
          The skill is the method. The MCP server brings the material and the measuring.
        </p>
      </div>
      <table className="skill-table" aria-labelledby={`${uid}-title`}>
        <thead>
          <tr>
            <td />
            <th scope="col">Skill</th>
            <th scope="col">With the server</th>
          </tr>
        </thead>
        <tbody>
          {rows(parts).map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <Cell value={row.skill} />
              <Cell value={row.server} />
            </tr>
          ))}
        </tbody>
      </table>
      <div className="skill-add">
        <p className="text-caption text-fg-muted">
          The prompt has your agent add the skill and the server, then check that both work.
        </p>
        <button
          type="button"
          aria-label={skill.copied ? undefined : "Copy the command that adds the skill"}
          className={button("secondary", "md", "min-w-36")}
          onClick={skill.copy}
        >
          <span aria-live="polite">{skill.copied ? "Copied" : "Copy command"}</span>
        </button>
        <button
          type="button"
          aria-label={
            copied === "both" ? undefined : "Copy the prompt that adds the skill and the server"
          }
          className={button("primary", "md", "min-w-36")}
          onClick={() => {
            copy("both", both.code, both.toast);
            track("copy_mcp", { client: "onboarding_prompt", placement: "skill" });
            if (POSTHOG_ENABLED) {
              posthog?.capture("agent_prompt_copied", { surface: "skill", client: "prompt" });
            }
          }}
        >
          <span aria-live="polite">{copied === "both" ? "Copied" : "Copy prompt"}</span>
        </button>
      </div>
    </section>
  );
}

function Cell({ value }: { value: boolean | string }) {
  if (typeof value === "string") return <td>{value}</td>;
  return (
    <td>
      {value && <Icon name="check" size={20} />}
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </td>
  );
}
