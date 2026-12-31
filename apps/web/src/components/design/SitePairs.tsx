// The proof: each vibe-coded page before and after Kesai, the same width, side by side on a band in the
// redesigned page's own colour. Where the browser can, both pages scroll in step with this one.
// Nothing is drawn over the pictures.
import type { CSSProperties } from "react";
import { type DemoSite, SITES, siteShots } from "../../content/design-sites.ts";

const failed = (n: number) => `${n} ${n === 1 ? "check" : "checks"} failed`;

function Page({ site, arm, eager }: { site: DemoSite; arm: "before" | "after"; eager: boolean }) {
  const shot = siteShots(site.id, arm);
  const label = arm === "before" ? "Vibe coded" : "After Kesai";
  return (
    <figure className="min-w-0">
      <figcaption className="mb-3 flex flex-col gap-x-3 text-base sm:flex-row sm:text-lg">
        <span className="font-semibold">{label}</span>
        <span>{failed(site.failed[arm === "before" ? 0 : 1])}</span>
      </figcaption>
      <a
        href={shot.desktop}
        target="_blank"
        rel="noreferrer"
        aria-label={`${site.kind}, ${label.toLowerCase()}: open the full page`}
        className="site-page block overflow-hidden rounded-card bg-white"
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
    <section id="sites" aria-label="Sites before and after Kesai">
      {SITES.map((site, i) => (
        <article
          key={site.id}
          className="bg-(--band) py-8 text-(--ink) sm:py-12"
          style={{ "--band": site.band, "--ink": site.ink } as CSSProperties}
          aria-labelledby={`site-${site.id}`}
        >
          <div className="grid grid-cols-2 gap-3 px-3 sm:gap-5 sm:px-5">
            <Page site={site} arm="before" eager={i === 0} />
            <Page site={site} arm="after" eager={i === 0} />
          </div>
          <div className="mt-6 grid gap-x-5 gap-y-4 px-3 text-lg leading-snug sm:mt-8 sm:grid-cols-2 sm:px-5">
            <div>
              <h2
                id={`site-${site.id}`}
                className="text-4xl leading-none font-semibold tracking-[-0.045em] sm:text-5xl"
              >
                {site.kind}
              </h2>
              <p className="mt-3 max-w-xl">
                <strong className="font-semibold">We asked for:</strong> <q>{site.prompt}</q>
              </p>
            </div>
            <div className="max-w-xl space-y-3">
              <p>
                <strong className="font-semibold">Kesai flagged:</strong> {site.flagged}
              </p>
              <p>
                <strong className="font-semibold">The redesign:</strong> {site.changed}
              </p>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
