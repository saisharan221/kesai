// The benchmark, shown at a size you can read: three different briefs, prompt only on top and With
// Kesai underneath, each crop linking to the full build. The blind judge's verdict sits in the same
// view at reading size, because it went against Kesai.
import { Icon } from "@cc/ui";
import {
  type Arm,
  BENCH,
  BENCH_DATE,
  BENCH_PATH,
  type BenchBrief,
  benchShot,
  buildSrc,
} from "../../content/design-bench.ts";

const ROWS: { arm: Arm; label: string }[] = [
  { arm: "baseline", label: "Prompt only" },
  { arm: "kesai", label: "With Kesai" },
];

/** Which part of each 1440px build the crop shows: left edge and zoom, so its text stays legible. */
const CROP: Record<Arm, Record<BenchBrief["id"], { left: string; width: string }>> = {
  baseline: {
    dashboard: { left: "-13%", width: "168%" },
    settings: { left: "-20%", width: "182%" },
    pricing: { left: "-9%", width: "150%" },
  },
  kesai: {
    dashboard: { left: "0%", width: "168%" },
    settings: { left: "0%", width: "168%" },
    pricing: { left: "-9%", width: "150%" },
  },
};

const NUMBER = ["none", "one", "two", "all three"];

export function ThreeBriefs({ githubRepo }: { githubRepo: string }) {
  const lost = BENCH.filter((b) => b.preferred === "baseline").length;
  return (
    <section
      id="benchmark"
      className="theme-dark scroll-mt-16 overflow-hidden bg-bg py-16 md:py-24"
      aria-labelledby="benchmark-title"
    >
      <div className="frame grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        <h2
          id="benchmark-title"
          className="text-[clamp(3rem,9vw,7.5rem)] leading-[0.88] font-semibold tracking-[-0.06em]"
        >
          Three briefs, one look
        </h2>
        <p className="max-w-md text-lg leading-relaxed text-fg-muted lg:pb-2">
          We asked for a dashboard, a settings page and a pricing page. From the prompt alone, the
          model made cream paper, a serif and burnt orange every time.
        </p>
      </div>

      <div className="mt-10 flex flex-col gap-10 md:mt-14">
        {ROWS.map(({ arm, label }) => (
          <div key={arm}>
            <div className="flex flex-wrap items-baseline gap-x-3 px-5">
              <h3 className="text-xl font-semibold">{label}</h3>
              <p className="text-base text-fg-muted">Checked {BENCH_DATE}</p>
            </div>
            <ul className="mt-4 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:grid md:grid-cols-3 md:overflow-visible">
              {BENCH.map((b) => (
                <li key={b.id} className="w-[82vw] shrink-0 snap-start md:w-auto">
                  <a
                    href={buildSrc(b.id, arm)}
                    target="_blank"
                    rel="noreferrer"
                    className="group block"
                    aria-label={`Open the ${label} ${b.label.toLowerCase()} build`}
                  >
                    <div
                      className="relative aspect-[4/3] overflow-hidden rounded-item bg-white"
                      data-kesai-specimen=""
                    >
                      <img
                        src={benchShot(b.id, arm)}
                        alt={`${b.label}, ${label}`}
                        width={1440}
                        height={900}
                        loading="lazy"
                        decoding="async"
                        className="absolute top-0 h-auto max-w-none"
                        style={CROP[arm][b.id]}
                      />
                    </div>
                    <p className="mt-3 flex items-center justify-between gap-4 text-base">
                      <span className="inline-flex items-center gap-1 font-medium group-hover:underline group-hover:underline-offset-4">
                        {b.label}
                        <Icon name="arrowUpRight" size={14} />
                      </span>
                      <span className="text-fg-muted tabular-nums">
                        {b.checks[arm].fail} checks failed
                      </span>
                    </p>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="frame mt-14 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
        <p className="max-w-[26ch] text-[clamp(1.5rem,2.8vw,2.25rem)] leading-tight font-medium tracking-[-0.03em]">
          Fewer failed checks is not the same as better. A blind judge preferred the prompt-only
          build in {NUMBER[lost] ?? lost}.
        </p>
        <div className="text-base leading-relaxed text-fg-muted">
          <p className="max-w-md">
            It liked their editorial voice and called the Kesai dashboard competent but generic. The
            playbook has changed since. We have not re-run the test.
          </p>
          <details className="group mt-3">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-fg [&::-webkit-details-marker]:hidden">
              How we ran it
              <Icon
                name="chevronDown"
                size={16}
                className="text-fg-muted transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <div className="mt-2 max-w-md space-y-3">
              <p>
                Prompt-only builds from 3 Dec, With Kesai builds from {BENCH_DATE}. Same model, same
                briefs, one build each. The Kesai agents checked until nothing failed, so the counts
                lean their way.
              </p>
              <p>
                One judge from the same model family compared unlabelled screenshots. On 3 Dec a
                similar judge ranked Kesai builds first. Three briefs is a small sample.
              </p>
              <p>
                The counts are from that day. The checker has grown since and now finds faults in
                the Kesai builds too.{" "}
                <a
                  href={`https://github.com/${githubRepo}/${BENCH_PATH}`}
                  className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent-ink"
                >
                  Builds, prompts and verdicts
                </a>
              </p>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
