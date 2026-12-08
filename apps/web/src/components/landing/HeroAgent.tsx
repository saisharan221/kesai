// Hero MCP bar: "Kesai works inside your AI agent", said with the agents' own icons and the exact
// line to paste. One frame, one row on desktop: pick an agent on the left, its command (or Cursor's
// one-click install) on the right, Copy at the end. The full setup for every client lives in #mcp.
// Also the install bar on /design, with its own lead and link.
import { button, cn, Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { useId, useState } from "react";
import { HERO_CLIENTS, mcpClients } from "../../lib/mcp-clients.ts";
import { POSTHOG_ENABLED } from "../../lib/posthog.ts";
import { site } from "../../lib/site.ts";
import { ClientMark } from "./ClientMark.tsx";
import { useGooFill } from "./GooFill.tsx";
import { tabKeys, useCopied } from "./mcp-ui.ts";

type HeroClient = (typeof HERO_CLIENTS)[number];

const clients = mcpClients(site.MCP_URL, {
  siteUrl: site.SITE_URL,
  githubRepo: site.GITHUB_REPO,
});
const siteHost = site.SITE_URL.replace(/^https?:\/\//, "").replace(/\/+$/, "");

export interface HeroAgentProps {
  /** The bold lead above the bar. */
  title?: string;
  /** The quiet line after it. */
  note?: string;
  /** The link under the bar; null hides it. */
  more?: { href: string; label: string } | null;
  /** Rise in with the landing hero (needs the landing stylesheet). */
  reveal?: boolean;
  /** Frost the bar, for when it sits over moving imagery (the landing hero's wall). */
  frosted?: boolean;
  className?: string;
}

export function HeroAgent({
  title = "Give your agent taste.",
  note = "Kesai MCP, free, no API key.",
  more = { href: "#mcp", label: "See what your agent gets back" },
  reveal = true,
  frosted = true,
  className = "mt-9",
}: HeroAgentProps = {}) {
  const uid = useId();
  const posthog = usePostHog();
  const [active, setActive] = useState<HeroClient>("prompt");
  const { copied, copy, reset } = useCopied();
  const client = clients[active];
  const isPrompt = active === "prompt";
  const select = (id: HeroClient) => {
    setActive(id);
    reset();
  };

  return (
    <div
      className={cn("w-full max-w-full sm:w-[44rem]", className)}
      data-reveal={reveal ? "" : undefined}
      data-reveal-delay={reveal ? "0.72" : undefined}
    >
      <p className="mb-2.5 flex items-center gap-2 text-meta text-fg-muted">
        <span className="font-medium text-fg">{title}</span>
        <span>{note}</span>
      </p>
      <div
        className={cn(
          "flex flex-col gap-1.5 rounded-tile p-1.5 shadow-tile sm:flex-row sm:items-center",
          frosted ? "bg-surface/90 backdrop-blur-md" : "bg-surface",
        )}
      >
        <div
          role="tablist"
          aria-label="Add Kesai to"
          className="flex shrink-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]"
          onKeyDown={(e) => tabKeys(e, HERO_CLIENTS, active, select)}
        >
          {HERO_CLIENTS.map((id) => {
            const selected = id === active;
            const promptTab = id === "prompt";
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`${uid}-${id}`}
                data-tab={id}
                aria-selected={selected}
                aria-controls={`${uid}-panel`}
                aria-label={promptTab ? "Copy onboarding prompt for any agent" : clients[id].name}
                title={promptTab ? "Paste into any coding agent" : clients[id].name}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(id)}
                className={cn(
                  "rounded-item transition-[background-color,box-shadow,color] duration-200",
                  promptTab
                    ? "inline-flex h-10 shrink-0 items-center gap-1.5 px-2.5 text-meta font-medium"
                    : "grid size-10 shrink-0 place-items-center",
                  selected
                    ? "bg-surface-3 text-fg shadow-[inset_0_0_0_1px_var(--line-strong)]"
                    : "text-fg-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                <ClientMark
                  id={id}
                  size={promptTab ? 16 : 22}
                  className={promptTab ? undefined : "rounded-[6px]"}
                />
                {promptTab && <span>Prompt</span>}
              </button>
            );
          })}
        </div>
        <div
          id={`${uid}-panel`}
          role="tabpanel"
          aria-labelledby={`${uid}-${active}`}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-item bg-stage py-1.5 pr-1.5 pl-3.5"
        >
          {active === "cursor" && client.install ? (
            <>
              <span className="min-w-0 flex-1 truncate text-meta text-fg-muted">
                One click, then Cursor opens the sign-in.
              </span>
              <a href={client.install.href} className={button("primary", "sm", "gap-1.5")}>
                {client.install.label}
                <Icon name="arrowRight" size={13} />
              </a>
            </>
          ) : (
            <>
              <code
                key={active}
                className={cn(
                  "mcp-swap min-w-0 flex-1 truncate text-xs text-fg",
                  isPrompt ? "font-sans text-fg-muted" : "font-mono",
                )}
                title={client.code}
              >
                {client.lang === "shell" && <span className="text-fg-subtle select-none">$ </span>}
                {isPrompt
                  ? `Read ${siteHost}/llms.txt and set up Kesai MCP + skill for this project…`
                  : client.code}
              </code>
              <CopyButton
                copied={copied === active}
                onCopy={() => {
                  copy(active, client.code, client.toast);
                  if (POSTHOG_ENABLED) {
                    posthog?.capture(
                      isPrompt ? "agent_prompt_copied" : "mcp_setup_copied",
                      isPrompt
                        ? { surface: "hero_onboarding" }
                        : { surface: "hero", client: active },
                    );
                  }
                }}
                text={isPrompt ? "Copy prompt" : "Copy"}
                label={
                  isPrompt
                    ? "Copy agent onboarding prompt"
                    : `Copy ${client.name} ${client.lang === "url" ? "URL" : "command"}`
                }
              />
            </>
          )}
        </div>
      </div>
      {more && (
        <a
          href={more.href}
          className="group mt-2.5 inline-flex items-center gap-1 text-meta text-fg-subtle transition-colors hover:text-fg"
        >
          {more.label}
          <Icon
            name="arrowRight"
            size={12}
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </a>
      )}
    </div>
  );
}

/** Copy, with the landing's cobalt fill: on hover, and held full while it says "Copied". */
function CopyButton({
  copied,
  onCopy,
  text = "Copy",
  label,
}: {
  copied: boolean;
  onCopy: () => void;
  text?: string;
  label: string;
}) {
  const { ref, layer } = useGooFill<HTMLButtonElement>({ pills: 4, bubbles: 2, hold: copied });
  return (
    <button
      ref={ref}
      type="button"
      onClick={onCopy}
      className={button("primary", "sm", "goo-fill shrink-0 gap-1.5")}
      data-tone="cobalt"
      aria-label={label}
    >
      {layer}
      <span className="goo-label gap-1.5">
        <Icon name={copied ? "check" : "copy"} size={13} />
        <span aria-live="polite">{copied ? "Copied" : text}</span>
      </span>
    </button>
  );
}
