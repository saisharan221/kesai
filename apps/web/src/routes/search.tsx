// `/search?q=`: the shareable, full-page version of ⌘K. Results come from the same catalog search,
// as the cards the rest of the catalogue uses: comparisons, components, then libraries, with the
// ones that are only indexed last and saying so, so nobody opens an empty demo.
// Typing stays local and instant; the URL (and the loader) catch up once the reader pauses, and
// the previous results stay on screen until the new ones land, so the page never jumps.
import { plural } from "@cc/core";
import { cn, Icon, input } from "@cc/ui";
import {
  createFileRoute,
  Link,
  type SearchSchemaInput,
  useRouterState,
} from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { LibMark } from "../components/CompareGrid.tsx";
import { PreviewCard } from "../components/PreviewCard.tsx";
import { SiteLogo } from "../components/sites/SiteLogo.tsx";
import { TypeCard } from "../components/TypeCard.tsx";
import { fetchSearchResults, type SearchPageData } from "../lib/catalog.functions.ts";
import type { CompareHubSet, SearchHit } from "../lib/catalog.server.ts";
import { seo } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import { recents } from "../lib/store.ts";

const QUERY_MAX = 64;
const DEBOUNCE_MS = 250;

interface SearchPageSearch {
  q?: string;
}

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): SearchPageSearch => {
    const q = typeof search.q === "string" ? search.q.trim().slice(0, QUERY_MAX) : "";
    return q ? { q } : {};
  },
  loaderDeps: ({ search }) => ({ q: search.q ?? "" }),
  loader: ({ deps }) => fetchSearchResults({ data: { q: deps.q } }),
  head: ({ loaderData }) => {
    const q = loaderData?.q ?? "";
    const head = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: q ? `Search: ${q}` : "Search",
      description: q
        ? `Comparisons, live components and libraries matching “${q}” on ${site.SITE_NAME}.`
        : `Search ${site.SITE_NAME}: comparisons, live component previews and open-source UI libraries.`,
      path: "/search",
    });
    // Result pages are thin and endless; keep them out of the index (links are still followed).
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex, follow" }] };
  },
  component: SearchPage,
});

function SearchPage() {
  const data = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const loading = useRouterState({ select: (s) => s.isLoading });
  const total =
    data.sets.length + data.components.length + data.libraries.length + data.sites.length;
  const inputRef = useRef<HTMLInputElement>(null);

  // Typing stays local (zero lag); the URL catches up once the reader pauses.
  const [query, setQuery] = useState(search.q ?? "");
  const synced = useRef(search.q ?? "");
  useEffect(() => {
    // Back/forward or a shared link changed ?q= underneath us.
    const urlQ = search.q ?? "";
    if (urlQ !== synced.current) {
      synced.current = urlQ;
      setQuery(urlQ);
    }
  }, [search.q]);

  const commit = (value: string, replace = true) => {
    const q = value.trim().slice(0, QUERY_MAX);
    synced.current = q;
    navigate({ search: q ? { q } : {}, replace, resetScroll: false });
  };

  // `commit` is recreated each render; the debounce only cares about the text.
  useEffect(() => {
    if (query.trim() === synced.current) return;
    const timer = setTimeout(() => commit(query), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  // An empty landing focuses the box; a shared results link shouldn't pop a phone keyboard.
  useEffect(() => {
    if (!synced.current) inputRef.current?.focus();
  }, []);

  // Remember searches people actually landed on, like ⌘K does.
  useEffect(() => {
    if (data.q && total) recents.push(data.q);
  }, [data.q, total]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    commit(query, false);
  };

  const q = data.q;
  const typing = query.trim() !== q;
  const busy = loading || typing;

  return (
    <div className="frame pt-14 pb-10">
      <h1 className="text-4xl leading-[1.05] font-medium tracking-[-0.04em] break-words sm:text-5xl">
        {q ? `Results for “${q}”` : "Search the catalog"}
      </h1>

      <search className="mt-8 block max-w-2xl">
        <form onSubmit={onSubmit}>
          <div className="relative">
            <Icon
              name="search"
              size={16}
              className={cn(
                "pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 transition-colors",
                busy ? "animate-pulse text-accent-ink" : "text-fg-subtle",
              )}
            />
            <input
              ref={inputRef}
              type="search"
              name="q"
              className={cn(
                input,
                "h-12 pr-12 pl-11 text-base [&::-webkit-search-cancel-button]:hidden",
              )}
              placeholder="Search components, libraries, comparisons…"
              aria-label="Search the catalog"
              aria-busy={busy}
              maxLength={QUERY_MAX}
              spellCheck={false}
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  commit("");
                  inputRef.current?.focus();
                }}
                className="absolute top-1/2 right-2.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-surface-3 hover:text-fg"
              >
                <Icon name="x" size={15} />
              </button>
            )}
          </div>
        </form>
      </search>

      <p className="mt-4 min-h-6 text-sm text-fg-muted" aria-live="polite">
        {!q
          ? "Find a comparison, a component or a library."
          : total
            ? summary(data)
            : busy
              ? "Searching…"
              : data.dbConfigured
                ? `No matches for “${q}”. Try a component type like “dialog” or a library name.`
                : "Search isn't available on this deployment (no catalog database)."}
      </p>

      <div
        className={cn(
          "transition-opacity duration-200 motion-reduce:transition-none",
          busy && total ? "opacity-60" : "opacity-100",
        )}
      >
        {data.sets.length > 0 && (
          <Section title="Comparisons">
            <Types sets={data.sets} />
          </Section>
        )}

        {data.components.length > 0 && (
          <Section title="Components">
            <div className={CARDS}>
              {data.components.map((e, i) => (
                <PreviewCard key={e.id} entry={e} eager={!data.sets.length && i < 4} />
              ))}
            </div>
          </Section>
        )}

        {data.sites.length > 0 && (
          <Section title="Teardowns">
            <ul className={ROWS}>
              {data.sites.map((h) => (
                <li key={h.id} className="min-w-0">
                  <SiteRow hit={h} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        {data.libraries.length > 0 && (
          <Section title="Libraries">
            <ul className={ROWS}>
              {data.libraries.map((h) => (
                <li key={h.id} className="min-w-0">
                  <Link
                    to="/libraries/$slug"
                    params={{ slug: h.id.slice("library:".length) }}
                    className={ROW}
                  >
                    <LibMark name={h.title} logo={h.logo?.url} />
                    <RowText hit={h} />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {!total && data.popular.length > 0 && (
          <Section title={q ? "Popular comparisons instead" : "Popular comparisons"}>
            <Types sets={data.popular} />
          </Section>
        )}

        {(q || !data.popular.length) && (
          <p className="mt-14 text-sm text-fg-subtle">
            Looking for something broader? Browse{" "}
            <Link to="/compare" className={inlineLink}>
              all comparisons
            </Link>
            ,{" "}
            <Link to="/components" className={inlineLink}>
              component types
            </Link>{" "}
            or{" "}
            <Link to="/libraries" className={inlineLink}>
              the library directory
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}

const inlineLink =
  "text-fg-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg hover:decoration-accent";

const CARDS = "grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
const ROWS = "grid gap-3 md:grid-cols-2 xl:grid-cols-3";
const ROW =
  "flex min-h-16 min-w-0 items-center gap-3.5 rounded-tile bg-surface px-3.5 py-3 shadow-tile transition-colors hover:bg-surface-2 focus-visible:bg-surface-2";

function summary({ sets, components, sites, libraries }: SearchPageData): string {
  return [
    sets.length && plural(sets.length, "comparison"),
    components.length && plural(components.length, "component"),
    sites.length && plural(sites.length, "teardown result"),
    libraries.length && plural(libraries.length, "library", "libraries"),
  ]
    .filter(Boolean)
    .join(", ");
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14" aria-label={title}>
      <h2 className="mb-5 text-xl font-semibold tracking-[-0.025em]">{title}</h2>
      {children}
    </section>
  );
}

function Types({ sets }: { sets: CompareHubSet[] }) {
  return (
    <div className={CARDS}>
      {sets.map((s, i) => (
        <TypeCard
          key={s.type}
          type={s.type}
          label={s.label}
          count={s.libraryCount}
          collage={s.collage}
          eager={i < 4}
        />
      ))}
    </div>
  );
}

/** A product, or one part of it, in the teardowns. */
function SiteRow({ hit }: { hit: SearchHit }) {
  const [slug = "", screen, part] = hit.id.slice("site:".length).split("/");
  return (
    <Link
      to="/sites/$slug"
      params={{ slug }}
      search={screen && part ? { part: `${screen}/${part}` } : {}}
      className={ROW}
    >
      <SiteLogo name={hit.title} logo={hit.logo} size={24} />
      <RowText hit={hit} />
    </Link>
  );
}

function RowText({ hit }: { hit: SearchHit }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-ui font-medium text-fg">{hit.title}</span>
      <span className="block truncate text-meta text-fg-subtle">{hit.sub}</span>
    </span>
  );
}
