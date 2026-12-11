import { cn } from "@cc/ui";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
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

function DocsLayout() {
  return (
    <div className="frame grid gap-x-12 gap-y-8 pt-12 pb-24 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <nav
        aria-label="Docs"
        className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start"
      >
        <Link to="/docs" className="text-ui font-semibold tracking-[-0.01em] text-fg">
          Kesai MCP docs
        </Link>
        <div className="mt-6 grid gap-6 max-lg:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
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
      </nav>
      <Outlet />
    </div>
  );
}
