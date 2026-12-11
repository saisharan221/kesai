import { Badge, button, card, cn, input, SegmentedControl } from "@cc/ui";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { type ReactNode, useMemo, useState } from "react";
import { CHANGELOG, changelogEntry } from "../../content/changelog.ts";
import {
  fetchEmailAdmin,
  sendBroadcastEmail,
  sendTestEmail,
} from "../../lib/broadcast.functions.ts";
import {
  BLANK_DRAFT,
  digestDraft,
  draftFromChangelog,
  type EmailDraft,
  renderEmail,
  SEGMENT_KEYS,
  SEGMENTS,
  type Segment,
} from "../../lib/email.ts";
import { site } from "../../lib/site.ts";

interface Search {
  /** A changelog entry id, or `digest`, to start the draft from. */
  from?: string;
}

export const Route = createFileRoute("/admin/emails")({
  validateSearch: (s: Record<string, unknown>): Search =>
    typeof s.from === "string" ? { from: s.from.slice(0, 120) } : {},
  loader: () => fetchEmailAdmin({ data: {} }),
  component: EmailsPage,
});

function initialDraft(from?: string): EmailDraft {
  if (from === "digest") return digestDraft(site.SITE_URL);
  const entry = from ? changelogEntry(from) : undefined;
  return entry ? draftFromChangelog(entry, site.SITE_URL) : BLANK_DRAFT;
}

const fmt = new Intl.NumberFormat("en");
const label = "mb-2 block text-meta font-medium text-fg-muted";

type Outcome = { tone: "ok" | "error"; text: string } | null;

function EmailsPage() {
  const data = Route.useLoaderData();
  const { from } = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const [draft, setDraft] = useState<EmailDraft>(() => initialDraft(from));
  const [segment, setSegment] = useState<Segment>("admins");
  const [view, setView] = useState<"desktop" | "phone">("desktop");
  const [busy, setBusy] = useState<"test" | "send" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const preview = useMemo(
    () =>
      renderEmail(draft, {
        siteUrl: site.SITE_URL,
        unsubscribeUrl: `${site.SITE_URL}/email/unsubscribe`,
      }).html,
    [draft],
  );
  const reach = data.audience.segments[segment];
  const ready = draft.subject.trim().length > 0 && draft.markdown.trim().length > 0;
  const update = (patch: Partial<EmailDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setConfirming(false);
  };
  const start = (next: string | undefined) => {
    setDraft(initialDraft(next));
    setConfirming(false);
    navigate({ search: next ? { from: next } : {}, replace: true });
  };

  const run = async (kind: "test" | "send") => {
    setBusy(kind);
    setOutcome(null);
    try {
      const result =
        kind === "test"
          ? await sendTestEmail({ data: { draft } })
          : await sendBroadcastEmail({ data: { draft, segment, expectedCount: reach.reachable } });
      const where =
        kind === "test"
          ? data.admin.email
          : `${fmt.format(result.recipients)} ${result.recipients === 1 ? "person" : "people"}`;
      setOutcome(
        result.error
          ? {
              tone: "error",
              text: `${result.delivered} of ${result.recipients} sent. ${result.error}`,
            }
          : result.provider === "dry-run"
            ? {
                tone: "ok",
                text: `Dry run: would have sent to ${where}. Logged, nothing delivered.`,
              }
            : { tone: "ok", text: `Sent to ${where}.` },
      );
      setConfirming(false);
      await router.invalidate();
    } catch (error) {
      setOutcome({ tone: "error", text: error instanceof Error ? error.message : "Send failed." });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {!data.live ? (
        <p className="hairline rounded-card px-5 py-4 text-caption text-fg-muted">
          <span className="font-medium text-fg">Dry run.</span>{" "}
          <code className="font-mono">RESEND_API_KEY</code> isn't set, so sends are logged but
          nothing is delivered.
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className={card(false, "min-w-0 space-y-5 p-5")}>
          <div>
            <label htmlFor="start" className={label}>
              Start from
            </label>
            <select
              id="start"
              className={cn(input, "appearance-none pr-10 pointer-coarse:h-11")}
              value={from ?? ""}
              onChange={(e) => start(e.target.value || undefined)}
            >
              <option value="">Blank email</option>
              <option value="digest">Digest of the latest changes</option>
              {CHANGELOG.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  Changelog: {entry.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="subject" className={label}>
              Subject
            </label>
            <input
              id="subject"
              className={cn(input, "pointer-coarse:h-11")}
              value={draft.subject}
              maxLength={200}
              onChange={(e) => update({ subject: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="preheader" className={label}>
              Inbox preview line
            </label>
            <input
              id="preheader"
              className={cn(input, "pointer-coarse:h-11")}
              value={draft.preheader ?? ""}
              maxLength={200}
              onChange={(e) => update({ preheader: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="body" className={label}>
              Body, in Markdown
            </label>
            <textarea
              id="body"
              className="min-h-80 w-full rounded-tile bg-surface-2 p-4 font-mono text-caption leading-6 text-fg shadow-[inset_0_0_0_1px_var(--line)] outline-none focus:shadow-[0_0_0_2px_var(--accent)]"
              value={draft.markdown}
              maxLength={20_000}
              onChange={(e) => update({ markdown: e.target.value })}
            />
          </div>
        </section>

        <section className={card(false, "min-w-0 p-5")} aria-label="Preview">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-ui font-semibold text-fg">Preview</h2>
            <SegmentedControl
              label="Preview width"
              value={view}
              options={[
                { value: "desktop", label: "Desktop" },
                { value: "phone", label: "Phone" },
              ]}
              onChange={setView}
            />
          </div>
          <iframe
            title="Email preview"
            sandbox=""
            srcDoc={preview}
            className={cn(
              "mx-auto block h-[36rem] rounded-tile bg-white transition-[width]",
              view === "phone" ? "w-[390px] max-w-full" : "w-full",
            )}
          />
        </section>
      </div>

      <section className={card(false, "p-5")} aria-label="Send">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <h2 className="text-ui font-semibold text-fg">Audience</h2>
            <div className="mt-3">
              <SegmentedControl
                label="Audience"
                value={segment}
                options={SEGMENT_KEYS.map((s) => ({ value: s, label: SEGMENTS[s] }))}
                onChange={(s) => {
                  setSegment(s);
                  setConfirming(false);
                }}
              />
            </div>
            <p className="mt-3 text-caption text-fg-muted">
              <span className="font-mono text-fg tabular-nums">{fmt.format(reach.reachable)}</span>{" "}
              {reach.reachable === 1 ? "person" : "people"} will get it
              {reach.optedOut ? `, ${fmt.format(reach.optedOut)} unsubscribed` : ""}. From{" "}
              <span className="font-mono">{data.from}</span>.
              {data.audience.reason ? ` ${data.audience.reason}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={button("secondary", "md", "pointer-coarse:h-11")}
              disabled={!ready || busy !== null}
              onClick={() => run("test")}
            >
              {busy === "test" ? "Sending…" : "Send test to me"}
            </button>
            {confirming ? (
              <>
                <button
                  type="button"
                  className={button("ghost", "md", "pointer-coarse:h-11")}
                  onClick={() => setConfirming(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={button("accent", "md", "pointer-coarse:h-11")}
                  disabled={busy !== null}
                  onClick={() => run("send")}
                >
                  {busy === "send" ? "Sending…" : `Confirm: email ${fmt.format(reach.reachable)}`}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={button("primary", "md", "pointer-coarse:h-11")}
                disabled={!ready || reach.reachable === 0 || busy !== null}
                onClick={() => setConfirming(true)}
              >
                Send to {fmt.format(reach.reachable)} {reach.reachable === 1 ? "person" : "people"}
              </button>
            )}
          </div>
        </div>
        {outcome ? (
          <p
            role="status"
            className={cn(
              "mt-4 text-caption",
              outcome.tone === "error" ? "font-medium text-fg" : "text-fg-muted",
            )}
          >
            {outcome.tone === "error" ? "Not sent: " : ""}
            {outcome.text}
          </p>
        ) : null}
        {data.live && !data.unsubscribeReady ? (
          <p className="mt-4 text-caption font-medium text-fg">
            Set EMAIL_UNSUBSCRIBE_SECRET before sending: every email needs a working unsubscribe
            link.
          </p>
        ) : null}
      </section>

      <SendLog log={data.log} />
    </div>
  );
}

const STATUS: Record<string, string> = {
  test: "Test",
  dry_run: "Dry run",
  sending: "Sending",
  sent: "Sent",
  partial: "Partly sent",
  failed: "Failed",
};

function SendLog({ log }: { log: Awaited<ReturnType<typeof fetchEmailAdmin>>["log"] }) {
  let body: ReactNode;
  if (log === null) {
    body = (
      <p className="text-caption text-fg-muted">
        The send log needs the database, which isn't connected here.
      </p>
    );
  } else if (log.length === 0) {
    body = (
      <p className="text-caption text-fg-muted">
        Nothing sent yet. Tests and dry runs show up here too.
      </p>
    );
  } else {
    body = (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-caption">
          <thead>
            <tr className="border-b border-line text-left text-meta text-fg-muted">
              <th className="pb-2 font-medium max-sm:hidden">When</th>
              <th className="pb-2 font-medium">Subject</th>
              <th className="pb-2 font-medium max-md:hidden">Audience</th>
              <th className="pb-2 font-medium">Status</th>
              <th className="pr-4 pb-2 text-right font-medium">Delivered</th>
              <th className="pb-2 font-medium max-lg:hidden">By</th>
            </tr>
          </thead>
          <tbody>
            {log.map((row) => (
              <tr key={row.id} className="border-b border-line last:border-0">
                <td className="py-2.5 pr-4 font-mono text-meta whitespace-nowrap text-fg-muted max-sm:hidden">
                  {new Date(row.createdAt).toLocaleString("en", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "UTC",
                  })}
                </td>
                <td className="max-w-[18rem] py-2.5 pr-4 text-fg">
                  <span className="line-clamp-2" title={row.subject}>
                    {row.subject}
                  </span>
                </td>
                <td className="py-2.5 pr-4 text-fg-muted max-md:hidden">
                  {SEGMENTS[row.segment as Segment] ??
                    (row.segment === "test" ? "You" : row.segment)}
                </td>
                <td className="py-2.5 pr-4" title={row.error ?? undefined}>
                  <Badge>{STATUS[row.status] ?? row.status}</Badge>
                </td>
                <td className="py-2.5 pr-4 text-right font-mono text-fg tabular-nums">
                  {row.delivered}/{row.recipients}
                </td>
                <td className="py-2.5 text-fg-muted max-lg:hidden">{row.createdBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <section className={card(false, "p-5")}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-ui font-semibold text-fg">Send log</h2>
        <Link to="/admin/changelog" className="text-caption text-fg-muted hover:text-fg">
          Draft from the changelog
        </Link>
      </div>
      {body}
    </section>
  );
}
