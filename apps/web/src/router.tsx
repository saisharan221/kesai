import { button } from "@cc/ui";
import { createRouter, Link, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { routeTree } from "./routeTree.gen.ts";

/** The not-found and error pages share one layout: the page frame, a title, one line, actions. */
function StatusPage({
  title,
  line,
  children,
}: {
  title: string;
  line: string;
  children: ReactNode;
}) {
  return (
    <div className="frame pt-14 pb-16 lg:pt-10">
      <h1 className="list-title">{title}</h1>
      <p className="mt-4 max-w-2xl text-ui text-fg-muted">{line}</p>
      <div className="mt-8 flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

function NotFound() {
  return (
    <StatusPage title="Page not found" line="There is no page at this address.">
      <Link to="/" className={button("accent", "md")}>
        Go home
      </Link>
      <Link to="/search" className={button("secondary", "md")}>
        Search
      </Link>
    </StatusPage>
  );
}

function ErrorPage() {
  const router = useRouter();
  return (
    <StatusPage title="Something went wrong" line="This page failed to load. Try it again.">
      {/* Loads the page's data again; the `reset` it is given only shows the same failure again. */}
      <button type="button" onClick={() => router.invalidate()} className={button("accent", "md")}>
        Try again
      </button>
      <Link to="/" className={button("secondary", "md")}>
        Go home
      </Link>
    </StatusPage>
  );
}

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    // Loader data stays fresh for a minute: an intent-preloaded route renders from cache on click,
    // and Back/Forward reuse what was already loaded instead of refetching on every navigation.
    defaultStaleTime: 60_000,
    defaultPreloadStaleTime: 60_000,
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: ErrorPage,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
