// The site's main action, in one capsule: pick your agent by its icon, copy the line that adds Kesai
// to it. On the home page #mcp lists every client; /docs has a guide for each.
import { button, cn, Icon } from "@cc/ui";
import { useId, useState } from "react";
import { type McpClientId, mcpClients } from "../lib/mcp-clients.ts";
import { POSTHOG_ENABLED, posthog } from "../lib/posthog.ts";
import { site } from "../lib/site.ts";
import { type Placement, track } from "../lib/track.ts";
import { ClientMark } from "./ClientMark.tsx";
import { tabKeys, useCopied } from "./mcp-ui.ts";

const clients = mcpClients(site.MCP_URL, {
  siteUrl: site.SITE_URL,
  githubRepo: site.GITHUB_REPO,
});
const host = site.SITE_URL.replace(/^https?:\/\//, "").replace(/\/+$/, "");

const CHOICES = [
  { id: "prompt", label: "Any agent" },
  { id: "claude-code", label: "Claude Code" },
  { id: "cursor", label: "Cursor" },
  { id: "codex", label: "Codex" },
  { id: "skill", label: "Skill" },
] as const satisfies readonly { id: McpClientId; label: string }[];

type Choice = (typeof CHOICES)[number]["id"];

/** What the bar shows; the prompt is long, so it is shown as what it asks for. */
const SHOWN: Partial<Record<Choice, string>> = {
  prompt: `Read ${host}/llms.txt and set up Kesai`,
  cursor: "Opens Cursor and adds Kesai",
};

export function ConnectBar({ placement, className }: { placement: Placement; className?: string }) {
  const uid = useId();
  const [choice, setChoice] = useState<Choice>("prompt");
  const { copied, copy, reset } = useCopied();
  const client = clients[choice];
  const report = () => {
    const asked = choice === "prompt" ? "onboarding_prompt" : choice;
    if (choice === "skill") track("copy_skill", { placement });
    else track("copy_mcp", { client: asked, placement });
    if (POSTHOG_ENABLED) {
      const event = choice === "prompt" ? "agent_prompt_copied" : "mcp_setup_copied";
      posthog.capture(event, { surface: placement, client: choice });
    }
  };
  const pick = (id: Choice) => {
    setChoice(id);
    reset();
  };
  return (
    <div className={cn("connect", className)}>
      <div className="connect-bar">
        <div
          role="tablist"
          aria-label="Your agent"
          className="connect-agents tips-below"
          onKeyDown={(e) =>
            tabKeys(
              e,
              CHOICES.map((c) => c.id),
              choice,
              pick,
            )
          }
        >
          {CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              id={`${uid}-${c.id}`}
              data-tab={c.id}
              data-tip={c.label}
              aria-label={c.label}
              aria-selected={c.id === choice}
              aria-controls={`${uid}-panel`}
              tabIndex={c.id === choice ? 0 : -1}
              onClick={() => pick(c.id)}
              className="connect-agent"
            >
              {c.id === "skill" ? (
                <span className="connect-skill">
                  <Icon name="book" size={16} />
                </span>
              ) : (
                <ClientMark id={c.id === "prompt" ? "agents" : c.id} size={28} />
              )}
            </button>
          ))}
        </div>
        <div
          id={`${uid}-panel`}
          role="tabpanel"
          aria-labelledby={`${uid}-${choice}`}
          className="connect-line"
        >
          <code
            key={choice}
            className={cn(
              "connect-code",
              client.lang === "shell" ? "font-mono text-meta" : "font-sans text-ui",
            )}
          >
            {SHOWN[choice] ?? client.code}
          </code>
          {client.install ? (
            <a href={client.install.href} onClick={report} className={button("primary", "md")}>
              {client.install.label}
            </a>
          ) : (
            <button
              type="button"
              className={button("primary", "md", "min-w-24")}
              aria-label={
                choice === "prompt" ? "Copy the prompt" : `Copy the command for ${client.name}`
              }
              onClick={() => {
                copy(choice, client.code, client.toast);
                report();
              }}
            >
              {copied === choice && <Icon name="check" size={15} />}
              <span aria-live="polite">{copied === choice ? "Copied" : "Copy"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
