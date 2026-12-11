import { Badge, button, card } from "@cc/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CHANGELOG, CHANGELOG_TAGS, formatChangelogDate } from "../../content/changelog.ts";

export const Route = createFileRoute("/admin/changelog")({
  component: AdminChangelog,
});

/** Publishing is a PR to src/content/changelog.ts; this tab turns an entry into an email. */
function AdminChangelog() {
  return (
    <section className={card(false, "p-5")}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-ui font-semibold text-fg">Changelog entries</h2>
        <Link to="/admin/emails" search={{ from: "digest" }} className={button("secondary", "sm")}>
          Draft digest
        </Link>
      </div>
      <ol className="divide-y divide-line">
        {CHANGELOG.map((entry) => (
          <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <time dateTime={entry.date} className="w-28 shrink-0 font-mono text-meta text-fg-muted">
              {formatChangelogDate(entry.date)}
            </time>
            <Badge>{CHANGELOG_TAGS[entry.tag]}</Badge>
            <a
              href={`/changelog#${entry.id}`}
              className="min-w-0 basis-full text-caption text-fg hover:text-accent-ink sm:basis-0 sm:flex-1"
            >
              {entry.title}
            </a>
            <Link
              to="/admin/emails"
              search={{ from: entry.id }}
              className={button("secondary", "sm")}
            >
              Draft email
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-meta text-fg-muted">
        To publish an entry, add it to the top of{" "}
        <code className="font-mono">apps/web/src/content/changelog.ts</code> and merge.
      </p>
    </section>
  );
}
