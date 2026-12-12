import { cn } from "@cc/ui";
import { createFileRoute, Link, notFound, Outlet } from "@tanstack/react-router";
import { fetchAdminSession } from "../../lib/admin.functions.ts";

const TABS = [
  { to: "/admin", label: "MCP ops", exact: true },
  { to: "/admin/emails", label: "Emails", exact: false },
  { to: "/admin/changelog", label: "Changelog", exact: false },
] as const;

/** `/admin/*`: a 404 for anyone who isn't a listed admin, so the area doesn't advertise itself. */
export const Route = createFileRoute("/admin")({
  beforeLoad: async () => {
    const admin = await fetchAdminSession();
    if (!admin) throw notFound();
    return { admin };
  },
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const { admin } = Route.useRouteContext();
  return (
    <div className="frame pt-8 pb-24">
      <title>Kesai admin</title>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <p className="text-meta font-medium text-fg-muted">Internal</p>
          <h1 className="mt-2 text-4xl leading-none font-medium tracking-[-0.04em] text-fg">
            Kesai admin
          </h1>
        </div>
        <p className="text-meta text-fg-muted">
          Signed in as <span className="font-mono text-fg-muted">{admin.email}</span>
        </p>
      </div>
      <nav aria-label="Admin sections" className="mt-6 flex gap-1 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            activeOptions={{ exact: tab.exact }}
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-full px-4 text-meta font-medium transition-colors pointer-coarse:h-11",
              "text-fg-muted hover:bg-surface-2 hover:text-fg",
              "data-[status=active]:bg-primary data-[status=active]:text-primary-fg",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}
