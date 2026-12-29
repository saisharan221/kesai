// Where the page ends: the same dunes as the hero, now at night, and every agent Kesai works with,
// each one click away. #mcp is linked from the header, the docs and the agent-readable files.
import { button, cn, Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { type McpClientId, mcpClients } from "../../lib/mcp-clients.ts";
import { POSTHOG_ENABLED } from "../../lib/posthog.ts";
import { site } from "../../lib/site.ts";
import { track } from "../../lib/track.ts";
import { ClientMark } from "../ClientMark.tsx";
import { Mark } from "../Logo.tsx";
import { useCopied } from "../mcp-ui.ts";

const clients = mcpClients(site.MCP_URL, {
  siteUrl: site.SITE_URL,
  githubRepo: site.GITHUB_REPO,
});

/** Name, and what the button gives you when it isn't the command itself. */
const ROWS: readonly { id: McpClientId; name: string; line?: string }[] = [
  { id: "claude-code", name: "Claude Code" },
  { id: "cursor", name: "Cursor", line: "One click, then sign in" },
  { id: "codex", name: "Codex" },
  { id: "vscode", name: "VS Code", line: "One click, then sign in" },
  { id: "claude-desktop", name: "Claude Desktop", line: "Settings, Connectors, paste the address" },
  { id: "antigravity", name: "Antigravity", line: "Paste into mcp_config.json" },
  { id: "skill", name: "Skill" },
  { id: "prompt", name: "Any other agent", line: "A prompt that sets it up" },
];

const LINK =
  "rounded-sm underline decoration-white/45 underline-offset-4 transition-colors hover:decoration-white";

export function Connect() {
  const uid = useId();
  const posthog = usePostHog();
  const { copied, copy } = useCopied();
  const report = (id: McpClientId) => {
    if (id === "skill") track("copy_skill", { placement: "home_setup" });
    else
      track("copy_mcp", {
        client: id === "prompt" ? "onboarding_prompt" : id,
        placement: "home_setup",
      });
    if (POSTHOG_ENABLED) {
      posthog?.capture(id === "prompt" ? "agent_prompt_copied" : "mcp_setup_copied", {
        surface: "home_setup",
        client: id,
      });
    }
  };
  return (
    <section id="mcp" aria-labelledby={`${uid}-title`} className="page-section frame scroll-mt-0">
      <div className="home-connect">
        <img
          src="/media/stage/night.webp"
          alt=""
          width={1824}
          height={1080}
          loading="lazy"
          decoding="async"
          className="page-photo"
        />
        <div className="home-connect-copy">
          <h2 id={`${uid}-title`} className="page-heading">
            Add it to your agent
          </h2>
          <p className="mt-4 text-[1.0625rem] leading-relaxed text-white/85">
            Free, with one sign-in and no API key.
          </p>
          <p className="mt-4 flex gap-6 text-ui text-white/85">
            <Link to="/docs" className={LINK}>
              Setup guides
            </Link>
            <Link to="/skill" className={LINK}>
              What's in the skill
            </Link>
          </p>
        </div>
        <ul className="home-clients" aria-label="Agents Kesai works with">
          {ROWS.map(({ id, name, line }) => {
            const client = clients[id];
            return (
              <li key={id} className="home-client">
                {id === "skill" ? (
                  <Mark size={26} />
                ) : (
                  <ClientMark id={id} size={26} className="rounded-[6px]" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{name}</p>
                  {/* A phone has no terminal to read the command for, and no room for it. */}
                  <p className={cn("text-meta text-fg-muted", !line && "sm:hidden")}>
                    {line ?? "One terminal command"}
                  </p>
                  {!line && (
                    <p className="font-mono text-meta text-fg-muted [overflow-wrap:anywhere] max-sm:hidden">
                      {client.code}
                    </p>
                  )}
                </div>
                {client.install ? (
                  <a
                    href={client.install.href}
                    aria-label={client.install.label}
                    onClick={() => report(id)}
                    className={button("secondary", "md", "min-w-22")}
                  >
                    Add
                  </a>
                ) : (
                  <button
                    type="button"
                    aria-label={copied === id ? undefined : `Copy the setup for ${name}`}
                    onClick={() => {
                      copy(id, client.code, client.toast);
                      report(id);
                    }}
                    className={button("secondary", "md", "min-w-22")}
                  >
                    {copied === id && <Icon name="check" size={15} />}
                    <span aria-live="polite">{copied === id ? "Copied" : "Copy"}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
