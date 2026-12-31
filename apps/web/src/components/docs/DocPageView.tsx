import { type DocPage, outline } from "../../content/docs.ts";
import { site } from "../../lib/site.ts";
import { useActiveId } from "../../lib/use-active-id.ts";
import { OPEN_PARTS } from "../../parts.gen.ts";
import { Markdown } from "./DocArticle.tsx";
import { ToolReference } from "./ToolReference.tsx";

export function DocPageView({ page }: { page: DocPage }) {
  const body = page.body({ mcpUrl: site.MCP_URL, siteUrl: site.SITE_URL, parts: OPEN_PARTS });
  const sections = page.slug === "tools" ? [] : outline(body);
  const active = useActiveId(sections.map((s) => s.id));

  return (
    <div className="grid gap-12 xl:grid-cols-[minmax(0,42rem)_12rem]">
      <article className="min-w-0 max-w-[42rem]">
        <h1 className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.05] font-medium tracking-[-0.04em] text-fg">
          {page.title}
        </h1>
        <div className="mt-6">
          <Markdown source={body} siteUrl={site.SITE_URL} />
        </div>
        {page.slug === "tools" ? <ToolReference /> : null}
      </article>
      {sections.length > 1 ? (
        <nav
          aria-label="On this page"
          className="hidden xl:sticky xl:top-[calc(var(--header-h)+2rem)] xl:block xl:self-start"
        >
          <p className="mb-3 text-meta font-medium text-fg-muted">On this page</p>
          <ul className="space-y-2 text-meta">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={active === s.id ? "true" : undefined}
                  className={active === s.id ? "text-fg" : "text-fg-muted hover:text-fg"}
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
