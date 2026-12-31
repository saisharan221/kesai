// The first screen: one line, the install bar, and the first pair right under it.
import { SITES } from "../../content/design-sites.ts";
import { HeroAgent } from "../landing/HeroAgent.tsx";

export function DesignHero() {
  return (
    <section aria-labelledby="design-title" className="px-3 pt-7 pb-8 sm:px-5 sm:pt-6">
      <h1
        id="design-title"
        className="text-[clamp(3.25rem,12.6vw,16rem)] pb-[0.1em] leading-[0.96] font-semibold tracking-[-0.065em]"
      >
        AI slop, after Kesai
      </h1>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-center">
        <p className="max-w-xl text-lg leading-snug text-fg-muted">
          We vibe coded {SITES.length} pages with prompts like <q>make it pop more!!</q> Then we
          gave Claude the Kesai MCP and asked for a redesign. Here is what came back, untouched.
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
    </section>
  );
}
