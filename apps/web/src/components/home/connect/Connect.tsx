// Where the page ends: a socket in it for every agent Kesai works with. The plug goes into the one
// you use, and beside its cable is what connects it. #mcp is linked from the header, the docs and
// the agent-readable files.
import { cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { type McpClientId, mcpClients } from "../../../lib/mcp-clients.ts";
import { reduceMotion } from "../../../lib/motion.ts";
import { POSTHOG_ENABLED, posthog } from "../../../lib/posthog.ts";
import { site } from "../../../lib/site.ts";
import { track } from "../../../lib/track.ts";
import { ClientMark } from "../../ClientMark.tsx";
import { Mark } from "../../Logo.tsx";
import { useCopied } from "../../mcp-ui.ts";
import { useOnceSeen } from "../../useOnceSeen.ts";
import { useNear } from "../examples/useOnScreen.ts";
import { type Plug, plug } from "./plug.ts";

const clients = mcpClients(site.MCP_URL, {
  siteUrl: site.SITE_URL,
  githubRepo: site.GITHUB_REPO,
});
const host = site.SITE_URL.replace(/^https?:\/\//, "").replace(/\/+$/, "");
const TERMINAL = "Run this in a terminal, then sign in";
const CLICK = "One click, then sign in";

interface Agent {
  id: McpClientId;
  name: string;
  /** What to do with it. */
  how: ReactNode;
  /** What is shown, when that isn't what gets copied. */
  shown?: string;
  /** The same in fewer lines. */
  short?: string;
}
const AGENTS: readonly Agent[] = [
  { id: "claude-code", name: "Claude Code", how: TERMINAL },
  { id: "cursor", name: "Cursor", how: CLICK, shown: "Opens Cursor and adds Kesai" },
  { id: "codex", name: "Codex", how: TERMINAL },
  { id: "vscode", name: "VS Code", how: CLICK, shown: "Opens VS Code and adds Kesai" },
  { id: "claude-desktop", name: "Claude Desktop", how: "Paste this under Settings, Connectors" },
  {
    id: "antigravity",
    name: "Antigravity",
    how: "Paste this into mcp_config.json",
    short: JSON.stringify(JSON.parse(clients.antigravity.code)),
  },
  {
    id: "skill",
    name: "Skill",
    how: (
      <>
        For agents without MCP. <Link to="/skill">Read it first</Link>
      </>
    ),
  },
  {
    id: "prompt",
    name: "Any other",
    how: "Paste this to your agent, and it sets itself up",
    shown: `Read ${host}/llms.txt and set up Kesai`,
  },
];
const START = 0;

export function Connect() {
  const uid = useId();
  const field = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<Plug>(undefined);
  const near = useNear(field);
  const [at, setAt] = useState(START);
  const [live, setLive] = useState(false);
  /** The socket the plug is in, once it is. */
  const [inside, setInside] = useState<number>();
  const chosen = useRef(START);
  const used = useRef(false);
  const { copied, copy, reset } = useCopied();

  useEffect(() => {
    const [el, view] = [field.current, canvas.current];
    if (!near || !el || !view) return;
    const place = () => {
      const from = view.getBoundingClientRect();
      const boxes = [...el.querySelectorAll(".socket")].map((s) => s.getBoundingClientRect());
      const line = el.querySelector(".plug-line")?.getBoundingClientRect() ?? from;
      // On a small screen there is one socket for all of them.
      const one = boxes.pop();
      const sockets = boxes.map((b) => {
        const r = b.width || !one ? b : one;
        return [r.left - from.left + r.width / 2, r.top - from.top + r.height / 2] as const;
      });
      return {
        sockets,
        slot: [line.left - from.left + line.width / 2, line.top - from.top + 4] as const,
        size: (boxes[0]?.width || one?.width || 96) / 96,
      };
    };
    const made = plug(view, place, setInside);
    if (!made) return;
    machine.current = made;
    if (reduceMotion()) made.into(chosen.current, "once");
    setLive(true);
    const watch = new MutationObserver(made.draw);
    watch.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const size = new ResizeObserver(made.again);
    size.observe(el);
    return () => {
      watch.disconnect();
      size.disconnect();
      made.stop();
      machine.current = undefined;
    };
  }, [near]);

  const goTo = (n: number) => {
    chosen.current = n;
    used.current = true;
    setInside(undefined);
    machine.current?.into(n, reduceMotion() ? "once" : undefined);
  };
  useOnceSeen(field, () => !used.current && goTo(chosen.current), { when: live, threshold: 0.55 });

  const choose = (n: number) => {
    setAt(n);
    reset();
    goTo(n);
  };
  const report = (id: McpClientId) => {
    if (id === "skill") track("copy_skill", { placement: "home_setup" });
    else
      track("copy_mcp", {
        client: id === "prompt" ? "onboarding_prompt" : id,
        placement: "home_setup",
      });
    if (POSTHOG_ENABLED) {
      posthog.capture(id === "prompt" ? "agent_prompt_copied" : "mcp_setup_copied", {
        surface: "home_setup",
        client: id,
      });
    }
  };
  const agent = AGENTS[at] as (typeof AGENTS)[number];
  const client = clients[agent.id];

  return (
    <section id="mcp" aria-labelledby={`${uid}-title`} className="plug-in">
      <div className="frame">
        <div className="plug-words">
          <h2 id={`${uid}-title`} className="section-heading">
            Add it to your agent
          </h2>
          <p className="section-lede">
            Free, with one sign-in and no API key. The <Link to="/docs">setup guides</Link> go step
            by step.
          </p>
        </div>
        <div ref={field} className="plug-field" data-live={live || undefined}>
          <fieldset className="sockets">
            <legend className="sr-only">Your agent</legend>
            {AGENTS.map(({ id, name }, n) => (
              <label key={id} data-in={(live ? inside === n : at === n) || undefined}>
                <input
                  type="radio"
                  name={uid}
                  className="sr-only"
                  checked={n === at}
                  onChange={() => choose(n)}
                />
                {id === "skill" ? (
                  <Mark size={40} />
                ) : (
                  <ClientMark id={id} size={40} className="rounded-[10px]" />
                )}
                <span>{name}</span>
                <i className="socket">
                  <i />
                  <i />
                </i>
              </label>
            ))}
          </fieldset>
          <i className="socket socket-one" data-in={(live ? inside === at : true) || undefined}>
            <i />
            <i />
          </i>
          <div className="plug-line">
            <i className="plug-gland" />
            <div key={agent.id} className="plug-what">
              <p>{agent.how}</p>
              <code className={cn(!agent.shown && "font-mono")}>
                {agent.shown ?? agent.short ?? client.code}
              </code>
            </div>
            {client.install ? (
              <a
                href={client.install.href}
                className="plug-key"
                onClick={() => {
                  report(agent.id);
                  machine.current?.send();
                }}
              >
                <span>Add</span>
              </a>
            ) : (
              <button
                type="button"
                className="plug-key"
                aria-label={copied === agent.id ? undefined : `Copy the setup for ${agent.name}`}
                onClick={() => {
                  copy(agent.id, client.code, client.toast);
                  report(agent.id);
                  machine.current?.send();
                }}
              >
                <span aria-live="polite">
                  {copied === agent.id && <Icon name="check" size={16} />}
                  {copied === agent.id ? "Copied" : "Copy"}
                </span>
              </button>
            )}
          </div>
          <div aria-hidden="true" className="plug-air">
            <canvas ref={canvas} />
          </div>
        </div>
      </div>
    </section>
  );
}
