// The site's main action: pick your agent, copy the line that adds Kesai to it. On the home page
// #mcp lists every client; /docs has a guide for each.
import { button, cn, Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { useId, useState } from "react";
import { type McpClientId, mcpClients } from "../lib/mcp-clients.ts";
import { POSTHOG_ENABLED } from "../lib/posthog.ts";
import { site } from "../lib/site.ts";
import { type Placement, track } from "../lib/track.ts";
import { useCopied } from "./mcp-ui.ts";
import { Tabs } from "./Tabs.tsx";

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
  cursor: "One click, then sign in",
};

export function ConnectBar({ placement, className }: { placement: Placement; className?: string }) {
  const uid = useId();
  const posthog = usePostHog();
  const [choice, setChoice] = useState<Choice>("prompt");
  const { copied, copy, reset } = useCopied();
  const client = clients[choice];
  const report = () => {
    const asked = choice === "prompt" ? "onboarding_prompt" : choice;
    if (choice === "skill") track("copy_skill", { placement });
    else track("copy_mcp", { client: asked, placement });
    if (POSTHOG_ENABLED) {
      const event = choice === "prompt" ? "agent_prompt_copied" : "mcp_setup_copied";
      posthog?.capture(event, { surface: placement, client: choice });
    }
  };
  return (
    <div className={cn("w-full min-w-0", className)}>
      <Tabs
        items={CHOICES}
        value={choice}
        onChange={(id) => {
          setChoice(id);
          reset();
        }}
        label="Your agent"
        panelId={`${uid}-panel`}
        idPrefix={uid}
      />
      <div
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-${choice}`}
        // As round as a pill on one line. What people copy is never cut off, so it can take two.
        className="mt-2 flex min-h-14 items-center gap-3 rounded-[1.75rem] bg-surface-2 py-1.5 pr-2 pl-6"
      >
        <code
          className={cn(
            "min-w-0 flex-1 text-fg [overflow-wrap:anywhere]",
            client.lang === "shell"
              ? "font-mono text-meta"
              : "font-sans text-caption leading-snug text-balance",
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
  );
}
