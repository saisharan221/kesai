import { button, Icon } from "@cc/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { fetchChromeSummary } from "../../lib/catalog.functions.ts";
import { breadcrumbJsonLd, jsonLdScript, seo, webPageJsonLd } from "../../lib/seo.ts";
import { site } from "../../lib/site.ts";

const DESCRIPTION = `Who makes ${site.SITE_NAME} and why: coding agents build better screens when they have real product UI to work from. Free and open source.`;

export const Route = createFileRoute("/about/")({
  loader: () => fetchChromeSummary(),
  head: () => ({
    ...seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: "About",
      description: DESCRIPTION,
      path: "/about",
    }),
    scripts: [
      jsonLdScript([
        webPageJsonLd(site.SITE_URL, {
          type: "AboutPage",
          name: `About ${site.SITE_NAME}`,
          path: "/about",
          description: DESCRIPTION,
        }),
        breadcrumbJsonLd(site.SITE_URL, [{ name: "About", path: "/about" }]),
      ]),
    ],
  }),
  component: AboutPage,
});

const DEFAULT_REPO = "saisharan221/kesai";
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

const num = (n: number) => n.toLocaleString("en");

/** `2 Dec 2026` in UTC, or null for a missing or unparseable timestamp. */
function utcDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const inlineLink =
  "text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent";

function AboutPage() {
  const data = Route.useLoaderData();
  const repo = REPO_PATTERN.test(data.githubRepo ?? "") ? data.githubRepo : DEFAULT_REPO;
  const updated = utcDate(data.updatedAt);
  return (
    <article className="frame pt-14 pb-20 sm:pt-20">
      <h1 className="section-title">About {site.SITE_NAME}</h1>
      <p className="mt-6 mb-16 max-w-2xl text-xl leading-relaxed text-pretty text-fg sm:mb-20">
        Ask a coding agent for a dashboard and it draws one from memory, so it looks like everyone
        else&apos;s. {site.SITE_NAME} gives it something real to build with.
      </p>

      <Section title="What your agent gets">
        <p>
          It sees how shipped products solved the same screen, takes working components with their
          code and licence, and measures the finished page for signs of AI slop. That works in
          Claude Code, Cursor, Codex and any other agent that takes an MCP server or a skill.
        </p>
        <p>
          <Link to="/design" className={inlineLink}>
            Follow one prompt from start to finish
          </Link>
        </p>
      </Section>

      <Section title="Where the components come from">
        <p>
          From open-source projects, built from their own published code and shown in their own
          styling. Each one names its author and its licence.
          {data.previewCount > 0 && data.previewLibraryCount > 0 && (
            <>
              {" "}
              Today that is <span className="tabular-nums">{num(data.previewCount)}</span> live
              previews from <span className="tabular-nums">{num(data.previewLibraryCount)}</span>{" "}
              {data.previewLibraryCount === 1 ? "library" : "libraries"}
              {updated && data.updatedAt && (
                <>
                  , last updated on{" "}
                  <time dateTime={data.updatedAt} className="tabular-nums">
                    {updated}
                  </time>
                </>
              )}
              .
            </>
          )}
        </p>
        <p>
          <Link to="/about/methodology" className={inlineLink}>
            How previews are made and checked
          </Link>
        </p>
      </Section>

      <Section title="Who makes it">
        <p>
          Keenan Arsianto and Saisharan Raja, at Videntic. {site.SITE_NAME} is free and open source
          under the MIT licence. Neither browsing nor connecting an agent needs an account.
        </p>
        <p>
          <a
            href={`https://github.com/${repo}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1 ${inlineLink}`}
          >
            Source on GitHub
            <Icon name="arrowUpRight" size={14} />
          </a>
        </p>
      </Section>

      <Section title="Is your work shown here?">
        <p>
          We aren&apos;t affiliated with the libraries and products on {site.SITE_NAME}. If
          something about yours is wrong, or you would rather not be shown, tell us and we&apos;ll
          fix it or take it down.
        </p>
        <div className="pt-2">
          <Link
            to="/submit"
            search={{ kind: "opt_out" }}
            className={button("secondary", "md")}
            data-tip="Correct or remove a library"
          >
            Tell us
          </Link>
        </div>
      </Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-4 border-t border-line py-10 md:grid-cols-[14rem_minmax(0,1fr)] md:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,42rem)]">
      <h2 className="max-w-xs text-2xl leading-tight font-medium tracking-[-0.03em] text-balance text-fg">
        {title}
      </h2>
      <div className="space-y-4 text-base leading-relaxed text-fg-muted">{children}</div>
    </section>
  );
}
