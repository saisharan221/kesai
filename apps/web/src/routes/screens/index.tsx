import { button, chip, chipCount } from "@cc/ui";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ScreenCard } from "../../components/screens/ScreenCard.tsx";
import { fetchScreens } from "../../lib/screens.functions.ts";
import { breadcrumbJsonLd, itemListJsonLd, jsonLdScript, seo } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

interface ScreensSearch {
  /** A product screen pattern (dashboard, chat, search, table, auth, pricing…). */
  pattern?: string;
  /** Optional ground theme filter (light or dark). */
  theme?: "light" | "dark";
}

const DESCRIPTION =
  "Real product UI screens from shipped open-source apps: dashboards, AI chat workspaces, command palettes, data tables, auth flows, pricing matrices, settings, empty states, and docs — each traced to source with UX interaction mechanics.";

export const Route = createFileRoute("/screens/")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): ScreensSearch => {
    const out: ScreensSearch = {};
    if (typeof search.pattern === "string" && /^[a-z-]{1,24}$/.test(search.pattern)) {
      out.pattern = search.pattern;
    }
    if (search.theme === "light" || search.theme === "dark") {
      out.theme = search.theme;
    }
    return out;
  },
  loader: () => fetchScreens(),
  head: ({ loaderData }) => {
    const list = loaderData?.screens ?? [];
    return {
      ...seo({
        siteUrl: site.SITE_URL,
        siteName: site.SITE_NAME,
        title: "App screens: real product UI, traced to source",
        description: DESCRIPTION,
        path: "/screens",
      }),
      scripts: [
        jsonLdScript(breadcrumbJsonLd(site.SITE_URL, [{ name: "App screens", path: "/screens" }])),
        ...(list.length
          ? [
              jsonLdScript(
                itemListJsonLd(
                  site.SITE_URL,
                  "Product UI screens from open-source web applications",
                  list.map((s) => ({ name: s.name, path: `/screens/${s.slug}` })),
                ),
              ),
            ]
          : []),
      ],
    };
  },
  component: ScreensIndex,
});

function PatternFilter({
  current,
  theme,
  patterns,
  total,
}: {
  current?: string;
  theme?: "light" | "dark";
  patterns: { pattern: string; label: string; count: number }[];
  total: number;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const rail = ref.current;
    const on = rail?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!rail || !on) return;
    rail.scrollLeft = on.offsetLeft - rail.clientWidth / 2 + on.offsetWidth / 2;
  }, [current]);
  return (
    <nav
      ref={ref}
      aria-label="Product UI pattern"
      className="-mx-[var(--frame-x)] mt-8 flex gap-2 overflow-x-auto px-[var(--frame-x)] pb-1 [mask-image:linear-gradient(to_right,transparent,#000_var(--frame-x),#000_calc(100%-var(--frame-x)),transparent)] [scrollbar-width:none]"
    >
      <Link
        to="/screens"
        search={theme ? { theme } : {}}
        replace
        resetScroll={false}
        aria-current={!current ? "page" : undefined}
        className={chip(!current)}
      >
        All
        <span className={chipCount(!current)}>{total}</span>
      </Link>
      {patterns.map((p) => {
        const on = p.pattern === current;
        return (
          <Link
            key={p.pattern}
            to="/screens"
            search={{ pattern: p.pattern, ...(theme ? { theme } : {}) }}
            replace
            resetScroll={false}
            aria-current={on ? "page" : undefined}
            className={chip(on)}
          >
            {p.label}
            <span className={chipCount(on)}>{p.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function ScreensIndex() {
  const { screens, patterns } = Route.useLoaderData();
  const { pattern, theme } = Route.useSearch();
  const byPattern = pattern ? screens.filter((s) => s.pattern === pattern) : screens;
  const shown = theme ? byPattern.filter((s) => s.theme === theme) : byPattern;
  const lightCount = byPattern.filter((s) => s.theme === "light").length;
  const darkCount = byPattern.filter((s) => s.theme === "dark").length;

  return (
    <div className="frame pt-14 pb-16 lg:pt-10 [&_:focus-visible]:outline-fg">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl leading-none font-medium tracking-[-0.045em] sm:text-6xl lg:text-4xl lg:tracking-[-0.035em]">
            App screens
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-fg-muted lg:mt-2 lg:text-ui">
            Real product UI from shipped open-source apps, each with UX interaction mechanics and
            source links.
          </p>
        </div>
        {(lightCount > 0 || darkCount > 0) && (
          <nav className="flex items-center gap-1.5" aria-label="Filter by theme">
            <Link
              to="/screens"
              search={pattern ? { pattern } : {}}
              replace
              resetScroll={false}
              className={chip(!theme)}
            >
              Any theme
            </Link>
            <Link
              to="/screens"
              search={{ ...(pattern ? { pattern } : {}), theme: "light" }}
              replace
              resetScroll={false}
              className={chip(theme === "light")}
            >
              Light
              <span className={chipCount(theme === "light")}>{lightCount}</span>
            </Link>
            <Link
              to="/screens"
              search={{ ...(pattern ? { pattern } : {}), theme: "dark" }}
              replace
              resetScroll={false}
              className={chip(theme === "dark")}
            >
              Dark
              <span className={chipCount(theme === "dark")}>{darkCount}</span>
            </Link>
          </nav>
        )}
      </div>

      <PatternFilter current={pattern} theme={theme} patterns={patterns} total={screens.length} />

      {shown.length ? (
        <ul className="mt-8 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s, i) => (
            <li key={s.slug} className="min-w-0">
              <ScreenCard screen={s} showPattern={!pattern} eager={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 flex flex-col items-start gap-3">
          <p className="text-fg-muted">No product screens match that filter yet.</p>
          <Link to="/screens" search={{}} className={button("secondary", "sm")}>
            All app screens
          </Link>
        </div>
      )}
    </div>
  );
}
