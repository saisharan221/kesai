import { compactNumber, domainOf, humanizeSlug, repoUrl, typeLabel } from "@cc/core";
import { button, card, chip, cn, Icon, iconButton } from "@cc/ui";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Breadcrumbs, crumbLink } from "../../components/CompareGrid.tsx";
import { GroupHeading } from "../../components/GroupHeading.tsx";
import { LibMark } from "../../components/LibMark.tsx";
import { useCopied } from "../../components/mcp-ui.ts";
import { PreviewCard } from "../../components/PreviewCard.tsx";
import { ShowMore, useProgressive } from "../../components/ShowMore.tsx";
import { libraryAgentPrompt } from "../../lib/agent-prompts.ts";
import { fetchLibraryDetail } from "../../lib/catalog.functions.ts";
import type { LibraryDetail } from "../../lib/catalog.server.ts";
import { libraryComponents, libraryDescription, libraryTitle } from "../../lib/library-copy.ts";
import { POSTHOG_ENABLED, posthog } from "../../lib/posthog.ts";
import {
  breadcrumbJsonLd,
  canonicalUrl,
  encodePathSegment,
  jsonLdScript,
  seo,
} from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";
import { track } from "../../lib/track.ts";

export const Route = createFileRoute("/libraries/$slug")({
  loader: async ({ params }) => {
    const result = await fetchLibraryDetail({ data: { slug: params.slug } });
    // Only a configured catalog can say a library doesn't exist.
    if (result.dbConfigured && !result.detail) throw notFound();
    return result;
  },
  head: ({ params, loaderData }) => {
    const lib = loaderData?.detail?.library;
    const name = lib?.name ?? humanizeSlug(params.slug);
    const path = `/libraries/${encodePathSegment(params.slug)}`;
    const previewCount = loaderData?.detail?.previews.length ?? 0;
    const description = lib
      ? libraryDescription({
          name,
          description: lib.description,
          licence: lib.licenceClass === "not-stated" ? null : lib.licence,
          previews: previewCount,
        })
      : undefined;
    const scripts = [
      jsonLdScript(
        breadcrumbJsonLd(site.SITE_URL, [
          { name: "Libraries", path: "/libraries" },
          { name, path },
        ]),
      ),
    ];
    if (lib) {
      scripts.push(
        jsonLdScript({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: libraryComponents(name),
          url: canonicalUrl(site.SITE_URL, path),
          ...(description ? { description } : {}),
          about: {
            "@type": "SoftwareSourceCode",
            name,
            ...(lib.homepage ? { url: lib.homepage } : {}),
            ...(lib.repo ? { codeRepository: repoUrl(lib.repo) } : {}),
            license: lib.licence,
          },
        }),
      );
    }
    const head = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: libraryTitle({ name, previews: previewCount }),
      description,
      path,
    });
    // Thin pages (no previews) stay out of the index.
    if (lib && previewCount < 3) head.meta.push({ name: "robots", content: "noindex" });
    return { ...head, scripts };
  },
  component: LibraryDetailPage,
});

function LibraryDetailPage() {
  const { slug } = Route.useParams();
  const { detail } = Route.useLoaderData();

  if (!detail) {
    return (
      <div className="frame pt-14">
        <Breadcrumb name={humanizeSlug(slug)} />
        <h1 className="list-title">{humanizeSlug(slug)}</h1>
        <div className="hairline mt-10 rounded-stage p-8">
          <p className="max-w-2xl text-fg-muted">
            Library details aren&apos;t available on this deployment (no database configured).
          </p>
          <Link to="/libraries" className={button("secondary", "md", "mt-5")}>
            All libraries
          </Link>
        </div>
      </div>
    );
  }

  return <LibraryDetailView detail={detail} />;
}

const capital = (word: string | null) => word && word.charAt(0).toUpperCase() + word.slice(1);

function LibraryDetailView({ detail }: { detail: LibraryDetail }) {
  const { library: l, previews, items, compareTypes } = detail;
  const { copied, copy } = useCopied();

  const copyPrompt = async () => {
    const prompt = libraryAgentPrompt(l.slug, l.name, {
      siteUrl: site.SITE_URL,
      mcpUrl: site.MCP_URL,
      githubRepo: site.GITHUB_REPO,
    });
    if (!(await copy("prompt", prompt, `Agent prompt copied for ${l.name}`))) return;
    track("copy_part", { part: l.slug, placement: "library" });
    if (POSTHOG_ENABLED) {
      posthog.capture("agent_prompt_copied", {
        surface: "library_page",
        lib: l.slug,
      });
    }
  };
  // Large libraries render in steps so the first paint stays light.
  const previewPages = useProgressive(l.slug);
  const shownPreviews = previews.slice(0, previewPages.limit);
  const meta: [string, string | null][] = [
    ["Source", l.adapterLabel],
    ["Framework", capital(l.framework)],
    ["Licence", l.licenceClass === "not-stated" ? "Not stated" : l.licence],
    ["Pricing", capital(l.pricing)],
    ["Author", l.author],
    ["GitHub stars", l.stars ? compactNumber(l.stars) : null],
    ["Registry items", l.itemCount ? l.itemCount.toLocaleString("en") : null],
  ];

  return (
    <div className="frame pt-12">
      <Breadcrumb name={l.name} />
      <div className="flex flex-col gap-6 md:flex-row md:flex-wrap md:items-center md:gap-x-7">
        <LibMark name={l.name} logo={l.logo} size="lg" />
        <div className="min-w-0 flex-1 md:basis-64">
          <h1 className="list-title">{l.name}</h1>
          {l.archived ? (
            <p className="mt-2 text-ui text-warn">Archived by its author</p>
          ) : (
            l.featured && <p className="mt-2 text-ui text-fg-muted">Featured library</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyPrompt}
            className={button("primary", "md", "tip-start")}
            data-tip="Paste into Claude Code, Cursor or any coding agent"
          >
            <Icon name={copied ? "check" : "copy"} size={15} />
            {copied ? "Prompt copied" : "Copy agent prompt"}
          </button>
          {l.homepage && (
            <a
              href={l.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className={button("secondary", "md")}
            >
              {domainOf(l.homepage)}
              <Icon name="arrowUpRight" size={14} />
            </a>
          )}
          {l.repo && (
            <a
              href={repoUrl(l.repo)}
              target="_blank"
              rel="noopener noreferrer"
              className={button("ghost", "md")}
            >
              <Icon name="github" size={15} />
              Repository
            </a>
          )}
        </div>
      </div>
      {l.description && <p className="mt-6 max-w-3xl text-lg text-fg-muted">{l.description}</p>}

      <section className="mt-12 grid gap-8 md:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          {compareTypes.length > 0 && (
            <>
              <h2 className="meta-label mb-3">Compare its components</h2>
              <div className="flex flex-wrap gap-2.5">
                {compareTypes.map((t) => (
                  <Link
                    key={t.type}
                    to="/compare/$type"
                    params={{ type: t.type }}
                    className={chip(false)}
                  >
                    {t.label}
                    <Icon name="arrowRight" size={13} className="text-fg-subtle" />
                  </Link>
                ))}
              </div>
            </>
          )}
          <p className="mt-6 text-sm text-fg-subtle">
            Maintain {l.name}?{" "}
            <Link
              to="/submit"
              search={{ kind: "claim", library: l.slug }}
              className="text-fg underline decoration-line-strong underline-offset-4"
            >
              Claim this page
            </Link>{" "}
            or{" "}
            <Link
              to="/submit"
              search={{ kind: "opt_out", library: l.slug }}
              className="text-fg underline decoration-line-strong underline-offset-4"
            >
              opt out
            </Link>
            .
          </p>
        </div>
        <dl
          className={card(
            false,
            "grid grid-cols-[8rem_minmax(0,1fr)] gap-x-4 gap-y-3 self-start p-6 text-sm max-md:order-first",
          )}
        >
          {meta
            .filter((m): m is [string, string] => Boolean(m[1]))
            .map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-fg-subtle">{k}</dt>
                <dd
                  className={cn(
                    "break-words",
                    k === "Licence" && l.licenceClass === "not-stated" ? "text-warn" : "text-fg",
                  )}
                >
                  {v}
                </dd>
              </div>
            ))}
        </dl>
      </section>

      {previews.length > 0 && (
        <section className="mt-20" aria-labelledby="previews">
          <GroupHeading id="previews" count={previews.length}>
            Live previews
          </GroupHeading>
          <div className="grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {shownPreviews.map((p, i) => (
              <div key={p.id} className="lazy-cell [contain-intrinsic-size:auto_320px]">
                <PreviewCard entry={p} showLibrary={false} eager={i < 3} />
              </div>
            ))}
          </div>
          <ShowMore
            shown={shownPreviews.length}
            total={previews.length}
            noun="previews"
            onMore={previewPages.more}
            onAll={previewPages.all}
          />
        </section>
      )}

      {items.length > 0 && <RegistryItems library={l} items={items} />}
    </div>
  );
}

/** The start of an install command, up to its last word. */
const leadOf = (command: string) => command.slice(0, command.lastIndexOf(" ") + 1);

/** What the library's registry lists, each with the command that installs it. */
function RegistryItems({
  library: l,
  items,
}: {
  library: LibraryDetail["library"];
  items: LibraryDetail["items"];
}) {
  const pages = useProgressive(l.slug);
  const shown = items.slice(0, pages.limit);
  const { copied, copy } = useCopied();
  // The commands of a library start the same: that is said once, above them.
  const leads = new Set(items.flatMap((i) => (i.installCmd ? [leadOf(i.installCmd)] : [])));
  const lead = leads.size === 1 ? [...leads].join("") : "";

  const copyInstall = async (item: LibraryDetail["items"][number]) => {
    if (!item.installCmd) return;
    if (!(await copy(item.id, item.installCmd, "Install command copied"))) return;
    track("copy_part", { part: item.id, placement: "library" });
    if (POSTHOG_ENABLED) {
      posthog.capture("component_install_copied", {
        lib: l.slug,
        item: item.name,
        adapter: l.adapter,
      });
    }
  };

  return (
    <section className="mt-20" aria-labelledby="items">
      <GroupHeading
        id="items"
        count={
          l.itemCount > items.length
            ? `${items.length} of ${l.itemCount.toLocaleString("en")}`
            : items.length
        }
      >
        Registry items
      </GroupHeading>
      <div className="rounded-card bg-surface shadow-tile">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-meta text-fg-subtle">
            <tr className="*:py-3 *:align-baseline *:font-medium">
              <th className="pr-4 pl-5 md:w-2/5">Item</th>
              <th className="w-40 px-4 max-md:hidden">Type</th>
              <th className="max-md:w-19 max-md:pr-5 max-md:text-right md:pl-4">
                Install
                {lead && (
                  <span className="max-md:hidden">
                    {" "}
                    with <code className="ml-0.5 font-mono font-normal">{lead.trim()}</code>
                  </span>
                )}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((item) => (
              <tr key={item.id} className="align-top *:py-3.5 md:*:align-baseline">
                <td className="pr-4 pl-5 [overflow-wrap:anywhere]">
                  <span className="block font-medium text-fg">{item.title}</span>
                  {/* On a wide screen it stands at the end of the command. */}
                  <span className="block font-mono text-meta text-fg-subtle md:hidden">
                    {item.name}
                  </span>
                </td>
                <td className="px-4 text-fg-muted max-md:hidden">
                  {item.componentType && item.componentType !== "other"
                    ? typeLabel(item.componentType)
                    : "Other"}
                </td>
                <td className="pr-2.5 md:pl-4">
                  <div className="flex items-start justify-end gap-3">
                    <code className="min-w-0 flex-1 font-mono text-meta text-fg-muted [overflow-wrap:anywhere] max-md:hidden">
                      {item.installCmd?.slice(lead.length) ?? "None"}
                    </code>
                    {item.installCmd && (
                      <button
                        type="button"
                        aria-label={`Copy the install command of ${item.title}`}
                        data-tip="Copy install command"
                        className={iconButton("ghost", "sm", "tip-end -my-1.5")}
                        onClick={() => copyInstall(item)}
                      >
                        <Icon name={copied === item.id ? "check" : "copy"} size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShowMore
        shown={shown.length}
        total={items.length}
        noun="items"
        onMore={pages.more}
        onAll={pages.all}
      />
    </section>
  );
}

function Breadcrumb({ name }: { name: string }) {
  return (
    <Breadcrumbs
      className="mb-8"
      trail={[
        <Link key="libraries" to="/libraries" className={crumbLink}>
          Libraries
        </Link>,
      ]}
      current={name}
    />
  );
}
