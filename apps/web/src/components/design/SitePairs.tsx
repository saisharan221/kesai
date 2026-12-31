// The proof: each vibe-coded page before and after Kesai, the same width, side by side. Where the
// browser can, both pages scroll in step with this one. Nothing is drawn over the pictures.
import { type DemoSite, SITES, siteShots } from "../../content/design-sites.ts";

const failed = (n: number) => `${n} ${n === 1 ? "check" : "checks"} failed`;

function Page({ site, arm, eager }: { site: DemoSite; arm: "before" | "after"; eager: boolean }) {
  const shot = siteShots(site.id, arm);
  const label = arm === "before" ? "Vibe coded" : "After Kesai";
  return (
    <figure className="min-w-0">
      <figcaption className="mb-3 flex flex-col gap-x-3 text-base sm:flex-row">
        <span className="font-medium">{label}</span>
        <span className="text-fg-muted">{failed(site.failed[arm === "before" ? 0 : 1])}</span>
      </figcaption>
      <a
        href={shot.desktop}
        target="_blank"
        rel="noreferrer"
        aria-label={`${site.kind}, ${label.toLowerCase()}: open the full page`}
        className="site-page block overflow-hidden rounded-item bg-white ring-1 ring-line-strong"
        data-kesai-specimen=""
      >
        <picture>
          <source media="(max-width: 639px)" srcSet={shot.phone} />
          <img
            src={shot.desktop}
            alt={`${site.kind}, ${label.toLowerCase()}`}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            decoding="async"
            className="w-full"
          />
        </picture>
      </a>
    </figure>
  );
}

export function SitePairs() {
  return (
    <section
      id="sites"
      aria-label="Sites before and after Kesai"
      className="mx-auto max-w-[112rem] space-y-20 px-3 sm:px-5 md:space-y-28"
    >
      {SITES.map((site, i) => (
        <article key={site.id} aria-labelledby={`site-${site.id}`}>
          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <Page site={site} arm="before" eager={i === 0} />
            <Page site={site} arm="after" eager={i === 0} />
          </div>
          <div className="mt-6 grid gap-x-5 gap-y-5 text-base leading-relaxed text-fg-muted sm:grid-cols-2">
            <div className="max-w-xl space-y-2">
              <h2
                id={`site-${site.id}`}
                className="text-2xl leading-tight font-medium tracking-[-0.03em] text-fg"
              >
                {site.kind}
              </h2>
              <p>
                We asked for <q>{site.prompt}</q>. Kesai counted {site.flagged}
              </p>
            </div>
            <div className="max-w-xl space-y-2">
              <p className="text-2xl leading-tight font-medium tracking-[-0.03em] text-fg">
                Modelled on{" "}
                <a
                  href={site.follows.href}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-line-strong decoration-1 underline-offset-4 hover:decoration-fg"
                >
                  {site.follows.name}
                </a>
              </p>
              <p>{site.changed}</p>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
