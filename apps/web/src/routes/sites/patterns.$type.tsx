// One component type across real products: every product's version, one row each, with its
// keyboard score, the product's licence and the kit when there is one. The library side of the
// same type is /compare/<type>; each page links to the other. Earlier (legacy) captures wait
// behind a quiet link, as on /sites.
import { typeLabel } from "@cc/core";
import { Icon } from "@cc/ui";
import { createFileRoute, Link, notFound, type SearchSchemaInput } from "@tanstack/react-router";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { CropStage } from "../../components/sites/Crop.tsx";
import { EarlierToggle } from "../../components/sites/EarlierToggle.tsx";
import { CellLabel } from "../../components/sites/SeenIn.tsx";
import { SiteLogo } from "../../components/sites/SiteLogo.tsx";
import { TeardownCard } from "../../components/sites/TeardownCard.tsx";
import { breadcrumbJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { fetchSites } from "../../lib/sites.functions.ts";
import type { GalleryPart } from "../../lib/sites.server.ts";
import { licenceShort } from "../../lib/teardown.ts";

const TYPE = /^[a-z0-9-]{1,40}$/;

export const Route = createFileRoute("/sites/patterns/$type")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): { earlier?: true } =>
    search.earlier === true || search.earlier === 1 || search.earlier === "1"
      ? { earlier: true }
      : {},
  loader: async ({ params }) => {
    if (!TYPE.test(params.type)) throw notFound();
    const { parts } = await fetchSites();
    // One row per product: its first part of this type.
    const seen = new Set<string>();
    const rows = parts.filter((p) => {
      if (p.type !== params.type || seen.has(p.site)) return false;
      seen.add(p.site);
      return true;
    });
    if (!rows.length) throw notFound();
    return { rows };
  },
  head: ({ params, loaderData }) => {
    const label = typeLabel(params.type);
    const path = `/sites/patterns/${params.type}`;
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: title(label, loaderData?.rows.filter((p) => !p.legacy).length ?? 2),
        description: `How real open-source products build a ${label.toLowerCase()}: each one's keyboard checks, licence and installable kit, side by side.`,
        path,
      }),
      scripts: [
        jsonLdScript(
          breadcrumbJsonLd(site.SITE_URL, [
            { name: "Teardowns", path: "/sites" },
            { name: label, path },
          ]),
        ),
      ],
    };
  },
  component: PatternPage,
});

/** Below this many products a table is mostly empty columns: show cards, as on /sites. */
const CARDS_BELOW = 4;

/** "Command menu in a real product" for one, "… in real products" for more. */
function title(label: string, n: number): string {
  return `${label} in ${n === 1 ? "a real product" : "real products"}`;
}

/** A product's part as a card: its kit (or none) and, muted, its keyboard checks and licence. */
function ProductCard({ p, eager }: { p: GalleryPart; eager: boolean }) {
  const t = p.teardown;
  const kit = t?.kit;
  const lead = kit
    ? `${kit.kind === "rebuild" ? "Clean-room rebuild" : "Extracted"} kit, ${licenceShort(kit.licence)}`
    : "No kit yet";
  const detail = [
    t?.keyboard ? `${t.keyboard.pass} of ${t.keyboard.total} keyboard checks pass` : null,
    t ? `${licenceShort(t.licence)} licence` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <TeardownCard
      slug={p.site}
      name={p.siteName}
      logo={p.siteLogo}
      part={p}
      reviewed={false}
      lead={lead}
      detail={detail || null}
      eager={eager}
      heading="h2"
    />
  );
}

const COLS = "lg:grid-cols-[9rem_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]";

function ProductRow({ p }: { p: GalleryPart }) {
  const t = p.teardown;
  const kit = t?.kit;
  return (
    <li
      className={`grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-8 ${COLS}`}
    >
      <Link
        to="/sites/$slug"
        params={{ slug: p.site }}
        search={{ part: p.key }}
        tabIndex={-1}
        aria-hidden="true"
      >
        <CropStage
          crop={p.crop}
          alt=""
          pad="p-2"
          className="aspect-[4/3] rounded-item shadow-tile"
        />
      </Link>
      <Link
        to="/sites/$slug"
        params={{ slug: p.site }}
        search={{ part: p.key }}
        className="group/part flex min-h-11 min-w-0 flex-col justify-center rounded-mini"
      >
        <span className="flex min-w-0 items-center gap-2">
          <SiteLogo name={p.siteName} logo={p.siteLogo} size={16} />
          <span className="truncate text-ui font-medium text-fg group-hover/part:underline group-hover/part:decoration-line-strong group-hover/part:underline-offset-4">
            {p.siteName}
          </span>
        </span>
        {/* The part's own name only when it says more than the page heading does. */}
        {(p.legacy || p.label.toLowerCase() !== p.typeLabel.toLowerCase()) && (
          <span className="mt-1 block truncate text-ui text-fg-muted" title={p.label}>
            {p.legacy ? "Public pages, not traced to source" : p.label}
          </span>
        )}
      </Link>
      {!p.legacy && (
        <>
          <div className="col-span-2 min-w-0 lg:col-span-1">
            <CellLabel>Keyboard</CellLabel>
            <span className="text-ui text-fg">
              {t?.keyboard ? `${t.keyboard.pass} of ${t.keyboard.total}` : "Not checked"}
            </span>
          </div>
          <div className="col-span-2 min-w-0 lg:col-span-1">
            <CellLabel>Licence</CellLabel>
            <span className="text-ui text-fg">{t ? licenceShort(t.licence) : "Not checked"}</span>
          </div>
          <div className="col-span-2 min-w-0 lg:col-span-1">
            <CellLabel>Kit</CellLabel>
            <span className={kit ? "text-ui text-fg" : "text-ui text-fg-muted"}>
              {kit
                ? `${kit.kind === "rebuild" ? "Clean-room rebuild" : "Extracted"}, ${licenceShort(kit.licence)}`
                : "No kit yet"}
            </span>
          </div>
        </>
      )}
    </li>
  );
}

function PatternPage() {
  const { type } = Route.useParams();
  const { earlier: showEarlier } = Route.useSearch();
  const { rows } = Route.useLoaderData();
  const label = typeLabel(type);
  const teardowns = rows.filter((p) => !p.legacy);
  const earlier = rows.filter((p) => p.legacy);
  return (
    <div className="frame pt-10 pb-16 lg:pt-8 [&_:focus-visible]:outline-fg">
      <Breadcrumbs
        className="mb-5"
        trail={[
          <Link key="sites" to="/sites" search={{}} className={crumbLink}>
            Teardowns
          </Link>,
        ]}
        current={label}
      />
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
        <h1 className="text-4xl leading-none font-medium tracking-[-0.035em]">
          {title(label, teardowns.length)}
        </h1>
        <Link
          to="/compare/$type"
          params={{ type }}
          className="tip-end inline-flex min-h-6 items-center gap-2 pointer-coarse:min-h-11 text-ui text-fg-muted hover:text-fg"
          data-tip={`Every library's ${label.toLowerCase()}, compared`}
        >
          See libraries
          <Icon name="arrowRight" size={13} />
        </Link>
      </div>

      {teardowns.length > 0 && teardowns.length < CARDS_BELOW ? (
        <ul
          aria-label={title(label, teardowns.length)}
          className="mt-12 grid gap-x-5 gap-y-12 md:grid-cols-2"
        >
          {teardowns.map((p, i) => (
            <li key={p.site} className="min-w-0">
              <ProductCard p={p} eager={i === 0} />
            </li>
          ))}
        </ul>
      ) : (
        <section aria-label={title(label, teardowns.length)} className="mt-16">
          <div
            aria-hidden="true"
            className={`hidden gap-x-8 pb-3 text-meta text-fg-muted lg:grid ${COLS}`}
          >
            <span />
            <span>Product</span>
            <span>Keyboard</span>
            <span>Licence</span>
            <span>Kit</span>
          </div>
          {teardowns.length ? (
            <ul className="flex flex-col gap-8 lg:gap-6">
              {teardowns.map((p) => (
                <ProductRow key={p.site} p={p} />
              ))}
            </ul>
          ) : (
            <p className="text-ui text-fg-muted">No teardown of a {label.toLowerCase()} yet.</p>
          )}
        </section>
      )}

      {earlier.length > 0 && (
        <div className="mt-16 flex flex-col gap-8">
          <div>
            <EarlierToggle shown={Boolean(showEarlier)} count={earlier.length} />
          </div>
          {showEarlier && (
            <ul aria-label="Earlier captures" className="flex flex-col gap-8 lg:gap-6">
              {earlier.map((p) => (
                <ProductRow key={p.site} p={p} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
