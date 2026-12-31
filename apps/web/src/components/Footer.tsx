// Site footer: a way onward from every page (what Kesai does, what there is to browse, top
// comparisons and libraries, about) and the switchboard: the wordmark spelled by a wall of toggle
// switches you can play.
import { cn, Icon, iconButton, kbd } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { ChromeData } from "../lib/catalog.functions.ts";
import { openConsentManager } from "../lib/consent.ts";
import { POSTHOG_ENABLED } from "../lib/posthog.ts";
import { site } from "../lib/site.ts";
import { openCommandMenu } from "./CommandMenu.tsx";
import { Logo } from "./Logo.tsx";
import { Switchboard } from "./Switchboard.tsx";
import { ThemeToggle } from "./ThemeToggle.tsx";

// inline-flex + min-h-6: a 24px hit area (WCAG 2.2 target size) without changing the rhythm.
const linkClass =
  "inline-flex min-h-6 items-center text-ui text-fg-muted transition-colors duration-200 hover:text-fg";

function Column({
  title,
  children,
  more,
}: {
  title: string;
  children: ReactNode;
  more?: ReactNode;
}) {
  return (
    <nav aria-label={title}>
      <h2 className="meta-label mb-5">{title}</h2>
      <ul className="space-y-3">
        {children}
        {more && <li>{more}</li>}
      </ul>
    </nav>
  );
}

function MoreLink({ to, children }: { to: "/compare" | "/libraries"; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="group inline-flex min-h-6 items-center gap-1.5 text-ui font-medium text-accent-ink transition-colors hover:text-fg"
    >
      {children}
      <Icon
        name="arrowRight"
        size={14}
        className="transition-transform duration-200 group-hover:translate-x-0.5"
      />
    </Link>
  );
}

const EMPTY: ChromeData = {
  libraryCount: 0,
  previewCount: 0,
  previewLibraryCount: 0,
  compareSetCount: 0,
  popularSets: [],
  topLibraries: [],
  updatedAt: null,
  githubRepo: "",
  cmsOrigin: null,
  teardownCount: 0,
};

export function Footer({ data = EMPTY, className }: { data?: ChromeData; className?: string }) {
  const updated = data.updatedAt
    ? new Date(data.updatedAt).toLocaleDateString("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : null;
  // The blog is served natively at /blog (WordPress.com content), so links stay on kesai.dev.
  const blogEnabled = Boolean(data.cmsOrigin);

  return (
    <footer className={cn("relative mt-36 pb-10", className)}>
      <div className="frame">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <Logo />
          <div className="flex items-center gap-2.5 max-sm:w-full">
            <button
              type="button"
              onClick={openCommandMenu}
              className="flex h-11 w-[21rem] max-w-full items-center gap-3 whitespace-nowrap rounded-full bg-surface px-4.5 text-sm text-fg-subtle shadow-tile transition-colors hover:bg-surface-2 hover:text-fg-muted max-sm:w-full"
            >
              <Icon name="search" size={16} />
              <span>
                {data.previewCount
                  ? `Search ${data.previewCount.toLocaleString("en")} previews`
                  : "Search components and libraries"}
              </span>
              <span className="ml-auto flex gap-1 max-sm:hidden">
                <kbd className={kbd}>⌘</kbd>
                <kbd className={kbd}>K</kbd>
              </span>
            </button>
            {data.githubRepo && (
              <a
                href={`https://github.com/${data.githubRepo}`}
                className={iconButton("secondary", "md", "max-sm:hidden")}
                aria-label="Source on GitHub"
                data-tip="Source on GitHub"
                rel="noopener"
              >
                <Icon name="github" size={17} />
              </a>
            )}
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 max-sm:hidden">
              <ThemeToggle />
            </span>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-3 lg:grid-cols-5">
          <Column title="Your agent">
            <li>
              <Link to="/" hash="mcp" className={linkClass}>
                Connect
              </Link>
            </li>
            <li>
              <Link to="/design" className={linkClass}>
                How it works
              </Link>
            </li>
            <li>
              <Link to="/skill" className={linkClass}>
                Skill
              </Link>
            </li>
            <li>
              <Link to="/docs" className={linkClass}>
                Docs
              </Link>
            </li>
            <li>
              <Link to="/design/tells" className={linkClass}>
                AI slop signs
              </Link>
            </li>
            <li>
              <a href="/llms.txt" className={linkClass}>
                llms.txt
              </a>
            </li>
            {data.githubRepo && (
              <li>
                <a
                  href={`https://github.com/${data.githubRepo}`}
                  className={cn(linkClass, "inline-flex items-center gap-1.5")}
                  rel="noopener"
                >
                  GitHub
                  <Icon name="arrowUpRight" size={13} className="text-fg-subtle" />
                </a>
              </li>
            )}
          </Column>
          <Column title="Browse">
            {data.teardownCount > 0 && (
              <li>
                <Link to="/sites" className={linkClass}>
                  Teardowns
                </Link>
              </li>
            )}
            <li>
              <Link to="/sections" className={linkClass}>
                Sections
              </Link>
            </li>
            <li>
              <Link to="/compare" className={linkClass}>
                Compare
              </Link>
            </li>
            <li>
              <Link to="/components" className={linkClass}>
                Components
              </Link>
            </li>
            <li>
              <Link to="/libraries" className={linkClass}>
                Libraries
              </Link>
            </li>
            <li>
              <Link to="/shortlist" className={linkClass}>
                Shortlist
              </Link>
            </li>
            <li>
              <Link to="/submit" className={linkClass}>
                Submit a library
              </Link>
            </li>
          </Column>
          <Column
            title="Popular comparisons"
            more={
              <MoreLink to="/compare">
                {data.compareSetCount ? `All ${data.compareSetCount}` : "All comparisons"}
              </MoreLink>
            }
          >
            {data.popularSets.map((s) => (
              <li key={s.type}>
                <Link to="/compare/$type" params={{ type: s.type }} className={linkClass}>
                  {s.label}
                </Link>
              </li>
            ))}
          </Column>
          <Column
            title="Top libraries"
            more={
              <MoreLink to="/libraries">
                {data.libraryCount ? `All ${data.libraryCount}` : "All libraries"}
              </MoreLink>
            }
          >
            {data.topLibraries.map((l) => (
              <li key={l.slug}>
                <Link to="/libraries/$slug" params={{ slug: l.slug }} className={linkClass}>
                  {l.name}
                </Link>
              </li>
            ))}
          </Column>
          <Column title="About">
            <li>
              <Link to="/about" className={linkClass}>
                About Kesai
              </Link>
            </li>
            {blogEnabled && (
              <li>
                <Link to="/blog" className={linkClass}>
                  Blog
                </Link>
              </li>
            )}
            <li>
              <Link to="/changelog" className={linkClass}>
                Changelog
              </Link>
            </li>
            <li>
              <Link to="/about/methodology" className={linkClass}>
                How previews are made
              </Link>
            </li>
            <li>
              <Link to="/about/methodology" hash="licences" className={linkClass}>
                Licence policy
              </Link>
            </li>
            <li>
              <Link to="/submit" search={{ kind: "opt_out" }} className={linkClass}>
                Opt out or correct
              </Link>
            </li>
            {(site.GTM_ID || POSTHOG_ENABLED) && (
              <li>
                <button type="button" onClick={openConsentManager} className={linkClass}>
                  Cookie settings
                </button>
              </li>
            )}
          </Column>
        </div>
      </div>

      <Switchboard className="mt-24" />

      <div className="frame mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-meta text-fg-subtle">
        <p>{updated ? `Updated ${updated}` : `© ${new Date().getFullYear()} ${site.SITE_NAME}`}</p>
        <p>Not affiliated with any listed library or product</p>
      </div>
    </footer>
  );
}
