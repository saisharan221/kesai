import { cn } from "@cc/ui";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { DOC_GROUPS, DOC_PAGES } from "../../content/docs.ts";
import blogStylesheet from "../../styles/blog.css?url";

export const Route = createFileRoute("/docs")({
  head: () => ({ links: [{ rel: "stylesheet", href: blogStylesheet }] }),
  component: DocsLayout,
});

const linkClass = cn(
  "block rounded-item px-3 py-2 text-caption text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg",
  "data-[status=active]:bg-surface-2 data-[status=active]:font-medium data-[status=active]:text-fg",
);

function DocsNav() {
  return (
    <div className="grid gap-6">
      {DOC_GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-1 px-3 text-meta font-medium text-fg-muted">{group}</p>
          <ul>
            {DOC_PAGES.filter((p) => p.group === group).map((p) => (
              <li key={p.slug}>
                {p.slug === "quickstart" ? (
                  <Link to="/docs" activeOptions={{ exact: true }} className={linkClass}>
                    {p.title}
                  </Link>
                ) : (
                  <Link to="/docs/$slug" params={{ slug: p.slug }} className={linkClass}>
                    {p.title}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div>
        <p className="mb-1 px-3 text-meta font-medium text-fg-muted">More</p>
        <ul>
          <li>
            <Link to="/changelog" className={linkClass}>
              Changelog
            </Link>
          </li>
          <li>
            <a href="/docs.md" className={linkClass}>
              All docs as Markdown
            </a>
          </li>
        </ul>
      </div>
    </div>
  );
}

function DocsLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const slug = pathname.replace(/^\/docs\/?/, "") || "quickstart";
  const current = DOC_PAGES.find((p) => p.slug === slug)?.title ?? "Docs";
  return (
    <div className="frame grid gap-x-12 gap-y-6 pt-10 pb-24 lg:grid-cols-[13rem_minmax(0,1fr)] lg:pt-12">
      <nav
        aria-label="Docs"
        className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start"
      >
        <Link
          to="/docs"
          className="hidden text-ui font-semibold tracking-[-0.01em] text-fg lg:block"
        >
          Kesai MCP docs
        </Link>
        <div className="-mx-3 mt-6 hidden lg:block">
          <DocsNav />
        </div>
        {/* Phones: the article leads; the full nav is one tap away. Re-keyed per page so it closes. */}
        <details key={pathname} className="rounded-tile bg-surface shadow-tile lg:hidden">
          <summary className="flex h-12 cursor-pointer items-center justify-between px-4 text-caption text-fg">
            <span>
              <span className="text-fg-muted">Docs: </span>
              {current}
            </span>
            <span className="text-meta text-fg-muted">Menu</span>
          </summary>
          <div className="px-1 pb-3">
            <DocsNav />
          </div>
        </details>
      </nav>
      <Outlet />
    </div>
  );
}
