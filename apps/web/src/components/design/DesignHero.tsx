// The first screen: what Kesai does, in one line and one picture. The headline names the problem,
// the install bar is the action, and the picture under it is the claim shown on real output.
import { Icon } from "@cc/ui";
import { PROOF_BUILDS, PROOF_DATE } from "../../content/design-bench.ts";
import { HeroAgent } from "../landing/HeroAgent.tsx";
import { BeforeAfter } from "./BeforeAfter.tsx";

export function DesignHero() {
  return (
    <section aria-labelledby="design-title">
      <div className="bg-accent text-accent-fg">
        <div className="frame pt-10 pb-4 sm:pb-5">
          <h1
            id="design-title"
            className="text-[clamp(2.5rem,7.8vw,7rem)] leading-[0.92] font-semibold tracking-[-0.055em]"
          >
            <span className="block">AI design has tells.</span>
            <span className="block">Kesai catches them.</span>
          </h1>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center lg:gap-16">
            <p className="max-w-lg text-lg leading-snug">
              A free MCP for Claude Code, Cursor and Codex. Your agent studies real product screens,
              then checks its own page until nothing fails.
            </p>
            <HeroAgent
              title=""
              note=""
              more={null}
              reveal={false}
              frosted={false}
              className="sm:w-full"
            />
          </div>
        </div>
      </div>
      <BeforeAfter />
      <div className="frame flex flex-wrap justify-between gap-x-12 gap-y-3 py-5 text-base text-fg-muted">
        <p className="max-w-2xl leading-relaxed">
          Two real builds, unedited. Same model, same support dashboard brief. The Kesai agent was
          also asked for <q>soft, very rounded, calm</q>. Both checked at three sizes on{" "}
          {PROOF_DATE}.
        </p>
        <p className="flex flex-wrap gap-x-6">
          {PROOF_BUILDS.map((b) => (
            <a
              key={b.href}
              href={b.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent sm:min-h-8"
            >
              {b.label}
              <Icon name="arrowUpRight" size={14} />
            </a>
          ))}
        </p>
      </div>
    </section>
  );
}
