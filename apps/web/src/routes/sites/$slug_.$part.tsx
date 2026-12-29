// One component of a product (/sites/excalidraw/help-dialog): the kit running live, where it sits
// in the product, the install command, its licence and checks. Everything else is behind Details.
// The product's page (/sites/<slug>) is the grid of its components; the breadcrumb leads back.
import { humanizeSlug, midSentence } from "@cc/core";
import { Icon } from "@cc/ui";
import { usePostHog } from "@posthog/react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import {
  MatchSection,
  matchHeading,
  partPrompt,
  Row,
  Rows,
  SourceRows,
} from "../../components/sites/Inspector.tsx";
import { PartFacts } from "../../components/sites/PartFacts.tsx";
import { PartHero } from "../../components/sites/PartHero.tsx";
import { initialState, StateStage } from "../../components/sites/StateStage.tsx";
import { CheckIt, KitRows } from "../../components/sites/Steps.tsx";
import { POSTHOG_ENABLED } from "../../lib/posthog.ts";
import { breadcrumbJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSitePage } from "../../lib/sites.functions.ts";
import type { PartView } from "../../lib/sites.server.ts";
import { captureDate, partSlug, sitePath } from "../../lib/sites.ts";
import { copyText } from "../../lib/store.ts";
import { licenceShort } from "../../lib/teardown.ts";
import { track } from "../../lib/track.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const Route = createFileRoute("/sites/$slug_/$part")({
  loader: async ({ params }) => {
    if (!SLUG.test(params.slug) || !SLUG.test(params.part)) throw notFound();
    const { page } = await fetchSitePage({ data: { slug: params.slug } });
    const part = page?.parts.find((p) => partSlug(p.key) === params.part);
    const screen = page?.screens.find((s) => s.slug === part?.screen);
    if (!page || !part || !screen) throw notFound();
    return { page, part, screen };
  },
  head: ({ params, loaderData }) => {
    const name = loaderData?.page.site.name ?? humanizeSlug(params.slug);
    const part = loaderData?.part;
    const label = part?.label ?? humanizeSlug(params.part);
    const path = `${sitePath(params.slug)}/${params.part}`;
    const image = part?.crop ?? null;
    const kit = part?.teardown?.kit;
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: kit ? `${label} from ${name}, with the code` : `${label} from ${name}`,
        description: kit
          ? `${name}'s ${midSentence(label)}, running live. Install its code in your React app with one command, under ${licenceShort(kit.licence)}.`
          : `${name}'s ${midSentence(label)}: where it sits in the product, its source and how it behaves.`,
        path,
        ...(image
          ? { image: image.light, imageWidth: image.width, imageHeight: image.height }
          : {}),
      }),
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd(site.SITE_URL, [
            { name: "Teardowns", path: "/sites" },
            { name, path: sitePath(params.slug) },
            { name: label, path },
          ]),
        ),
      ],
    };
  },
  component: PartPage,
});

/** A titled block inside Details: a plain heading above its content. */
function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h3 className="text-lg font-semibold tracking-[-0.02em] text-fg">{title}</h3>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** A match, or a reviewed "no match" (an empty search isn't "no match"). */
function hasMatchSection(part: PartView): boolean {
  return part.matches.length > 0 || Boolean(part.teardown?.noMatch);
}

/** "Reviewed 6 Dec 2026" or "In review": whether a person signed the part off. */
function reviewLine(part: PartView): string | null {
  const t = part.teardown;
  if (!t) return null;
  return t.gate?.pass ? `Reviewed ${captureDate(t.review?.at ?? t.gate.checkedAt)}` : "In review";
}

/** What Details holds, in a few words: "Source, states and 12 checks". */
function detailsLine(part: PartView): string {
  const t = part.teardown;
  const checks = t?.verification?.behaviour.checks.length ?? t?.a11y?.keyboard.length ?? 0;
  return checks ? `Source, states and ${checks} checks` : "Source and states";
}

function PartPage() {
  const { slug } = Route.useParams();
  const { page, part, screen } = Route.useLoaderData();
  const { site: s } = page;
  const t = part.teardown;
  const review = reviewLine(part);
  const posthog = usePostHog();
  const screenParts = page.parts.filter((p) => p.screen === screen.slug);

  // One selected state, shared by States and the kit comparison in Details.
  const first = initialState(part);
  const [state, setState] = useState(first);
  useEffect(() => setState(first), [first]);
  const navigate = Route.useNavigate();
  // Picking another part on the screen in States opens that part's page.
  const select = (key: string) =>
    navigate({ to: "/sites/$slug/$part", params: { slug, part: partSlug(key) } });

  return (
    <div className="frame pt-10 pb-24 lg:pt-8 [&_:focus-visible]:outline-fg">
      <Breadcrumbs
        className="mb-5"
        trail={[
          <Link key="sites" to="/sites" search={{}} className={crumbLink}>
            Teardowns
          </Link>,
          <Link key="site" to="/sites/$slug" params={{ slug }} className={crumbLink}>
            {s.name}
          </Link>,
        ]}
        current={part.label}
      />
      <div className="flex max-w-5xl min-w-0 flex-col gap-8">
        <h1 className="text-4xl leading-none font-medium tracking-[-0.035em]">{part.label}</h1>
        <PartHero key={part.key} part={part} screen={screen} siteName={s.name} />
        <PartFacts
          key={`facts-${part.key}`}
          part={part}
          siteName={s.name}
          site={s.teardown}
          onCopyPrompt={async () => {
            const prompt = partPrompt({
              siteSlug: s.slug,
              siteName: s.name,
              siteUrl: s.url,
              site: s.teardown,
              part,
            });
            if (!(await copyText(prompt, "Prompt copied"))) return;
            track("copy_part", { part: `${s.slug}/${part.key}`, placement: "teardown" });
            if (POSTHOG_ENABLED) {
              posthog?.capture("agent_prompt_copied", {
                surface: "site_inspector",
                site: s.slug,
                part: part.key,
              });
            }
          }}
        />
        <details className="group/details mt-4 border-t border-line pt-2">
          <summary className="-mx-3 flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-item px-3 text-ui font-medium text-fg transition-colors hover:bg-surface [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
              Details
              <span className="font-normal text-fg-muted">{detailsLine(part)}</span>
            </span>
            <Icon
              name="chevronDown"
              size={18}
              className="shrink-0 text-fg-muted transition-transform duration-150 group-open/details:rotate-180"
            />
          </summary>
          <div className="flex flex-col gap-14 pt-8">
            <Block title="Source">
              <div className="flex flex-col gap-3">
                <SourceRows site={s.teardown} part={part} screen={screen} />
                {t?.kit && <KitRows siteName={s.name} site={s.teardown} part={part} />}
                {review && (
                  <Rows>
                    <Row label="Review">{review}</Row>
                  </Rows>
                )}
              </div>
            </Block>
            <Block title="States">
              <StateStage
                key={part.key}
                siteName={s.name}
                screen={screen}
                screenParts={screenParts}
                part={part}
                onSelectPart={select}
                current={state}
                onCurrent={setState}
                source={
                  s.teardown?.version.commit
                    ? { repo: s.teardown.repo, commit: s.teardown.version.commit }
                    : null
                }
              />
            </Block>
            {t?.kit && t.verification ? (
              <Block title="Kit against the original">
                <CheckIt siteName={s.name} part={part} current={state} onCurrent={setState} />
              </Block>
            ) : (
              hasMatchSection(part) && (
                <Block title={matchHeading(part)}>
                  <MatchSection key={part.key} siteName={s.name} part={part} />
                </Block>
              )
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
