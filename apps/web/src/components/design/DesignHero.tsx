// The first screen: one line, the install bar, and the first pair right under it.
import { SITES } from "../../content/design-sites.ts";
import { HeroAgent } from "../landing/HeroAgent.tsx";

export function DesignHero() {
  return (
    <section aria-labelledby="design-title" className="px-3 pt-8 pb-8 sm:px-5 sm:pt-10">
      <h1
        id="design-title"
        className="text-[clamp(3.25rem,11.7vw,15rem)] leading-[0.86] font-semibold tracking-[-0.065em]"
      >
        Your site, after Kesai
      </h1>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-center">
        <p className="max-w-xl text-lg leading-snug text-fg-muted">
          We gave Claude the Kesai MCP and {SITES.length} sites made from free templates. These are
          its redesigns, exactly as they came back.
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
