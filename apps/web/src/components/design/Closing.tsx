// The close: how the redesigns were made, behind disclosures, then the one action.
import { CHECK_COUNT, WORKFLOW } from "@cc/core/design-playbook";
import { Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DOGFOOD } from "../../content/design-bench.ts";
import { RESCORED, SITES, SITES_DATE, SITES_RUN } from "../../content/design-sites.ts";
import { site } from "../../lib/site.ts";
import { HeroAgent } from "../landing/HeroAgent.tsx";
import { useCopied } from "../landing/mcp-ui.ts";

const ASK =
  "This page looks vibe coded. Pick the closest shipped product in Kesai, follow its design, and rebuild this with real components.";

function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-t border-line">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <Icon
          name="chevronDown"
          size={18}
          className="text-fg-muted transition-transform duration-200 group-open:rotate-180"
        />
      </summary>
      <div className="max-w-2xl pb-6 text-base leading-relaxed text-fg-muted">{children}</div>
    </details>
  );
}

export function HowItWorked() {
  return (
    <section
      className="frame grid gap-x-16 gap-y-8 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"
      aria-labelledby="how-title"
    >
      <h2
        id="how-title"
        className="text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.02] font-medium tracking-[-0.04em]"
      >
        How we made these
      </h2>
      <div className="border-b border-line">
        <More title={`The ${SITES.length} pages`}>
          <p>
            On {SITES_DATE}, Claude Haiku 5.5 built each page from four lazy prompts: what it is,{" "}
            <q>make it pop more!!</q>, more widgets, more emoji. We asked for this look on purpose.
            The products and their numbers are made up.
          </p>
          <p className="mt-3">
            Then Claude Opus 5.6, with only the Kesai MCP, got one prompt per page: pick the closest
            shipped product in Kesai, follow its design, and build with real open-source components
            under your own name and colour. We published what came back.
          </p>
          <p className="mt-3">
            That prompt matters. Our first one only said to redesign the page with Kesai. Claude
            searched a little, took no component code, and gave all {SITES.length} its own house
            style. We also asked for a second product on the server dashboard, because its first
            pick was the same as the sales one.
          </p>
          <p className="mt-3">
            Opus is a stronger model than Haiku, so we gave Haiku the same prompt and Kesai too, and
            scored every page the same way. The slop failed {RESCORED.before.join(" to ")} checks a
            page, Opus's rebuilds {RESCORED.opus.join(" to ")} and Haiku's{" "}
            {RESCORED.haiku.join(" to ")}. We didn't run either without Kesai.
          </p>
          <a
            href={`https://github.com/${site.GITHUB_REPO}/${SITES_RUN}`}
            className="mt-3 inline-flex min-h-11 items-center text-fg underline decoration-line underline-offset-4 hover:decoration-fg"
          >
            Every prompt, page and check
          </a>
        </More>
        <More title={`What the agent does, in ${WORKFLOW.length} steps`}>
          <ol className="grid list-decimal gap-x-10 gap-y-1 pl-6 sm:grid-cols-2">
            {WORKFLOW.map((s) => (
              <li key={s.id}>{s.title.replace(/: check_design$/, "")}</li>
            ))}
          </ol>
        </More>
        <More title="I already use a design skill">
          <p>
            Keep it. A skill puts rules in your agent's context. Kesai adds screens from shipped
            products to work from, and {CHECK_COUNT} checks on the page it renders.
          </p>
        </More>
        <More title="Does this page pass?">
          <p>
            {DOGFOOD.summary.fail === 0 ? "Yes" : "Not yet"}. {DOGFOOD.summary.fail} failed and{" "}
            {DOGFOOD.summary.warn} advisory warnings on {DOGFOOD.date}, at 1440, 768 and 390px wide,
            light and dark. Passing means no measured faults. It does not mean good.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-item bg-stage p-4 font-mono text-meta text-fg">
            <code>{DOGFOOD.command}</code>
          </pre>
        </More>
      </div>
    </section>
  );
}

export function Closing() {
  const { copied, copy } = useCopied();
  const link =
    "inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-4 hover:decoration-fg";
  return (
    <section aria-labelledby="add-title">
      <div className="frame pb-20 md:pb-32">
        <h2
          id="add-title"
          className="text-[clamp(2.5rem,5vw,4rem)] leading-[1.02] font-medium tracking-[-0.045em]"
        >
          Add Kesai to your agent
        </h2>
        <HeroAgent
          title=""
          note=""
          more={null}
          reveal={false}
          frosted={false}
          className="mt-8 sm:w-full lg:w-[52rem]"
        />
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-fg-muted">
          Free, no sign-in or API key. Then ask: <q>{ASK}</q>{" "}
          <button
            type="button"
            className="inline-flex h-11 items-center gap-2 rounded-full px-4 align-middle text-base font-medium transition-colors text-fg hover:bg-stage sm:h-9"
            onClick={() => copy("ask", ASK, "Prompt copied")}
            aria-label="Copy the example prompt"
          >
            <Icon name={copied === "ask" ? "check" : "copy"} size={14} />
            <span aria-live="polite">{copied === "ask" ? "Copied" : "Copy"}</span>
          </button>
        </p>
        <nav aria-label="More about the MCP" className="mt-10 flex flex-wrap gap-x-8 text-base">
          <Link to="/sites" className={link}>
            Browse the screens
          </Link>
          <a href="/auth.md" className={link}>
            Higher limits
          </a>
          <a href={`https://github.com/${site.GITHUB_REPO}`} className={link}>
            Source on GitHub
          </a>
        </nav>
      </div>
    </section>
  );
}
