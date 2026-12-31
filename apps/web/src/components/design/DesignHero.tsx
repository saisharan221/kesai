// The first screen: one line, the install bar, and the first pair right under it.
import { SITES } from "../../content/design-sites.ts";
import { HeroAgent } from "../landing/HeroAgent.tsx";

export function DesignHero() {
  return (
    <section aria-labelledby="design-title" className="frame pt-10 pb-10 md:pt-14">
      <h1
        id="design-title"
        className="text-[clamp(2.5rem,5vw,4rem)] leading-[1.02] font-medium tracking-[-0.045em]"
      >
        AI slop, after Kesai
      </h1>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-center">
        <p className="max-w-xl text-lg leading-snug text-fg-muted">
          We vibe coded {SITES.length} pages with prompts like <q>make it pop more!!</q> Then Claude
          rebuilt each one from a real product it found in Kesai. This is what came back, untouched.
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
