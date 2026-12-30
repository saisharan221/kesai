// The close: what the agent gets, in three lines with the real screens it studies, then the one
// action. The full loop, the design-skill question and this page's own score sit behind disclosures.
import { CHECK_COUNT, WORKFLOW } from "@cc/core/design-playbook";
import { cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DOGFOOD } from "../../content/design-bench.ts";
import type { DesignReference } from "../../lib/sites.server.ts";
import { HeroAgent } from "../landing/HeroAgent.tsx";
import { useCopied } from "../landing/mcp-ui.ts";

const ASK = "Build the analytics dashboard. Make it not look AI-generated.";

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

/** A reference in the current theme: its dark capture on dark pages, when it has one. */
function Screen({ r }: { r: DesignReference }) {
  const shot = (src: string, className?: string) => (
    <img
      src={src}
      alt={`${r.site.name}, ${r.title}`}
      width={r.width}
      height={r.height}
      loading="lazy"
      decoding="async"
      data-kesai-specimen=""
      className={cn(
        "aspect-[16/10] w-full rounded-tile object-cover object-top shadow-tile",
        className,
      )}
    />
  );
  if (!r.imageDark) return shot(r.image);
  return (
    <>
      {shot(r.image, "dark:hidden")}
      {shot(r.imageDark, "hidden dark:block")}
    </>
  );
}

export function AgentGets({ refs, total }: { refs: DesignReference[]; total: number }) {
  return (
    <section className="frame py-16 md:py-24" aria-labelledby="gets-title">
      <h2
        id="gets-title"
        className="max-w-[16ch] text-[clamp(2.25rem,4.8vw,4rem)] leading-none font-semibold tracking-[-0.05em]"
      >
        What your agent gets
      </h2>
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          {refs.length > 0 && (
            <ul className="grid grid-cols-2 gap-4">
              {refs.map((r, i) => (
                <li key={r.id} className={i === 0 ? "col-span-2" : "min-w-0"}>
                  <Screen r={r} />
                  <p className="mt-2 text-base text-fg-muted">{r.site.name}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <dl className="flex flex-col gap-8 text-lg leading-relaxed lg:justify-between lg:gap-10 lg:pb-8">
          <div>
            <dt className="text-3xl leading-tight font-semibold tracking-[-0.04em]">
              {total > 0 ? `${total} real product screens` : "Real product screens"}
            </dt>
            <dd className="mt-2 text-fg-muted">
              Shipped products, with measured type, spacing and radius, and notes on why each works.
              Agents study them. They never ship them.
            </dd>
          </div>
          <div>
            <dt className="text-3xl leading-tight font-semibold tracking-[-0.04em]">
              Components that fit
            </dt>
            <dd className="mt-2 text-fg-muted">
              Open-source parts matched to each screen, compared by size and licence, with the
              source.
            </dd>
          </div>
          <div>
            <dt className="text-3xl leading-tight font-semibold tracking-[-0.04em]">
              {CHECK_COUNT} checks
            </dt>
            <dd className="mt-2 text-fg-muted">
              Run on the rendered page at every size and theme. Each finding names the element and
              the fix.
            </dd>
          </div>
        </dl>
      </div>
      <div className="mt-14">
        <More title={`The full workflow, ${WORKFLOW.length} steps`}>
          <ol className="grid list-decimal gap-x-10 gap-y-1 pl-6 sm:grid-cols-2">
            {WORKFLOW.map((s) => (
              <li key={s.id}>{s.title.replace(/: check_design$/, "")}</li>
            ))}
          </ol>
        </More>
        <More title="I already use a design skill">
          <p>
            Keep it. A skill puts rules in your agent's context. Kesai adds real screens to work
            from and a check on the page it renders.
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

export function Closing({ githubRepo }: { githubRepo: string }) {
  const { copied, copy } = useCopied();
  const link =
    "inline-flex min-h-11 items-center underline decoration-accent-fg/50 underline-offset-4 hover:decoration-accent-fg";
  return (
    <section className="bg-accent text-accent-fg" aria-labelledby="add-title">
      <div className="frame py-16 md:py-24">
        <h2
          id="add-title"
          className="text-[clamp(3rem,7.7vw,6.75rem)] leading-[0.95] font-semibold tracking-[-0.06em]"
        >
          Add Kesai to your agent
        </h2>
        <HeroAgent
          title=""
          note=""
          more={null}
          reveal={false}
          frosted={false}
          className="mt-10 sm:w-full lg:w-[52rem]"
        />
        <p className="mt-6 text-lg leading-relaxed">
          Free, no sign-in or API key. Then ask: <q>{ASK}</q>{" "}
          <button
            type="button"
            className="inline-flex h-11 items-center gap-2 rounded-full px-4 align-middle text-base font-medium transition-colors hover:bg-accent-fg/15 sm:h-9"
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
          <a href={`https://github.com/${githubRepo}`} className={link}>
            Source on GitHub
          </a>
        </nav>
      </div>
    </section>
  );
}
