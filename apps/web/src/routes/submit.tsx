import { SUBMISSION_KINDS, type SubmissionKind } from "@cc/core";
import { button, cn, input, SegmentedControl } from "@cc/ui";
import { createFileRoute, Link, type SearchSchemaInput } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useState } from "react";
import { Answers } from "../components/Answers.tsx";
import { REQUESTS } from "../content/catalogue.ts";
import { POSTHOG_ENABLED, posthog } from "../lib/posthog.ts";
import { submissionInput } from "../lib/schemas.ts";
import { breadcrumbJsonLd, faqPageJsonLd, jsonLdScript, seo, webPageJsonLd } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import { createSubmission } from "../lib/submissions.functions.ts";

interface SubmitSearch {
  kind?: SubmissionKind;
  library?: string;
}

const COPY: Record<SubmissionKind, { label: string; title: string; body: string; cta: string }> = {
  submit: {
    label: "Submit",
    title: "Submit a library",
    body: "Point us at an open-source UI library (a shadcn registry, npm package or HTML/CSS kit). We index it, build previews from its own source and credit it on every copy.",
    cta: "Submit library",
  },
  claim: {
    label: "Claim",
    title: "Claim a library page",
    body: "Maintain a library listed here? Claim its page to correct details, choose featured components or add a logo. We verify ownership through the repository.",
    cta: "Send claim",
  },
  opt_out: {
    label: "Opt out",
    title: "Opt out",
    body: "Don't want your library shown here? Tell us which repository it is and we'll remove its previews and stop indexing it.",
    cta: "Request opt-out",
  },
};

const TITLE = "Submit a UI component library";
const DESCRIPTION =
  "Add an open-source UI library to Kesai: a shadcn registry, an npm package or an HTML and CSS kit. Or claim your library's page, or have it taken down.";

export const Route = createFileRoute("/submit")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): SubmitSearch => {
    const kind = (SUBMISSION_KINDS as readonly string[]).includes(String(search.kind))
      ? (search.kind as SubmissionKind)
      : undefined;
    const library =
      typeof search.library === "string" && /^[a-z0-9][a-z0-9._-]{0,119}$/i.test(search.library)
        ? search.library
        : undefined;
    return { ...(kind ? { kind } : {}), ...(library ? { library } : {}) };
  },
  head: () => ({
    ...seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
      path: "/submit",
    }),
    scripts: [
      jsonLdScript([
        webPageJsonLd(site.SITE_URL, {
          type: "ContactPage",
          name: TITLE,
          path: "/submit",
          description: DESCRIPTION,
        }),
        breadcrumbJsonLd(site.SITE_URL, [{ name: "Submit a library", path: "/submit" }]),
        faqPageJsonLd(REQUESTS),
      ]),
    ],
  }),
  component: SubmitPage,
});

type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "done" }
  /** `field` names the one to correct; without it, sending failed. */
  | { state: "error"; message: string; field?: string };

/** As a ref: moves the focus to what took the place of the form, which also reads it out. */
const takeFocus = (el: HTMLElement | null) => el?.focus();

function SubmitPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const kind = search.kind ?? "submit";
  const [repoUrl, setRepoUrl] = useState("");
  const [librarySlug, setLibrarySlug] = useState(search.library ?? "");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const copy = COPY[kind];
  const error = status.state === "error" ? status : null;
  const errorOf = (field: string) => (error?.field === field ? error.message : undefined);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = submissionInput.safeParse({ kind, repoUrl, librarySlug, notes });
    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      const field = String(issue?.path[0]);
      setStatus({ state: "error", field, message: issue?.message ?? "Check this field." });
      const control = event.currentTarget.elements.namedItem(field);
      if (control instanceof HTMLElement) control.focus();
      return;
    }
    setStatus({ state: "sending" });
    try {
      const result = await createSubmission({ data: { kind, repoUrl, librarySlug, notes } });
      if (result.ok) {
        if (POSTHOG_ENABLED) {
          posthog.capture("submission_created", { submission_kind: kind });
          posthog.info("submission request created", { submission_kind: kind });
        }
        setStatus({ state: "done" });
        setRepoUrl("");
        setNotes("");
      } else setStatus({ state: "error", message: result.error });
    } catch {
      setStatus({ state: "error", message: "Couldn't send that. Try again in a moment." });
    }
  };

  return (
    <div className="frame pt-14 lg:pt-10">
      <h1 className="list-title">{copy.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-fg-muted lg:mt-2 lg:text-ui">{copy.body}</p>

      <SegmentedControl
        className="mt-8"
        label="Request type"
        value={kind}
        options={SUBMISSION_KINDS.map((k) => ({ value: k, label: COPY[k].label }))}
        onChange={(next) => {
          setStatus({ state: "idle" });
          navigate({
            search: (prev) => ({ ...prev, kind: next === "submit" ? undefined : next }),
            replace: true,
          });
        }}
      />

      {status.state === "done" ? (
        <div className="mt-8 max-w-3xl rounded-stage bg-surface p-8 shadow-tile">
          <h2
            ref={takeFocus}
            tabIndex={-1}
            className="text-xl font-semibold tracking-[-0.025em] outline-none"
          >
            Thanks, we&apos;ve got it
          </h2>
          <p className="mt-2 text-fg-muted">
            Requests are reviewed by hand. We&apos;ll follow up through the repository if we need
            anything else.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={button("secondary", "md")}
              onClick={() => setStatus({ state: "idle" })}
            >
              Send another
            </button>
            <Link to="/libraries" className={button("ghost", "md")}>
              Browse libraries
            </Link>
          </div>
        </div>
      ) : (
        <form
          className="mt-8 max-w-3xl space-y-6 rounded-stage bg-surface p-6 shadow-tile sm:p-8"
          onSubmit={onSubmit}
          onChange={() => error && setStatus({ state: "idle" })}
          noValidate
          toolname="submit_library_request"
          tooldescription="Submit an open-source UI component library to Kesai, claim an existing library page, or request opt-out."
        >
          <Field
            label="Repository URL"
            hint="GitHub, GitLab or the library's homepage."
            name="repoUrl"
            error={errorOf("repoUrl")}
          >
            {(field) => (
              <input
                {...field}
                type="url"
                required
                inputMode="url"
                autoComplete="url"
                placeholder="https://github.com/owner/repo"
                toolparamdescription="Public repository or homepage URL for the UI component library."
                className={input}
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
              />
            )}
          </Field>
          {kind !== "submit" && (
            <Field
              label="Library slug"
              hint="As in /libraries/<slug>, if it's already listed."
              name="librarySlug"
              error={errorOf("librarySlug")}
            >
              {(field) => (
                <input
                  {...field}
                  placeholder="magicui"
                  toolparamdescription="Existing Kesai library slug as shown in /libraries/<slug>."
                  className={input}
                  value={librarySlug}
                  onChange={(e) => setLibrarySlug(e.target.value)}
                />
              )}
            </Field>
          )}
          <Field
            label="Notes"
            hint="Optional. Anything we should know."
            name="notes"
            error={errorOf("notes")}
          >
            {(field) => (
              <textarea
                {...field}
                rows={4}
                maxLength={2000}
                toolparamdescription="Optional context for maintainers reviewing the request (max 2000 characters)."
                className={cn(input, "h-auto rounded-tile py-3")}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            )}
          </Field>
          {error && !error.field && (
            <p role="alert" className="text-sm text-warn">
              {error.message}
            </p>
          )}
          <button
            type="submit"
            className={button("accent", "lg")}
            disabled={status.state === "sending"}
          >
            {status.state === "sending" ? "Sending…" : copy.cta}
          </button>
        </form>
      )}

      <Answers title="About these requests" items={REQUESTS} />
    </div>
  );
}

/** A labelled control with its hint, and the message to correct it by when it has one. */
function Field({
  label,
  hint,
  name,
  error,
  children,
}: {
  label: string;
  hint: string;
  name: string;
  error?: string;
  children: (control: {
    id: string;
    name: string;
    "aria-invalid"?: true;
    "aria-describedby": string;
  }) => ReactNode;
}) {
  const [hintId, errorId] = [`${name}-hint`, `${name}-error`];
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-fg">
        {label}
      </label>
      <p id={hintId} className="mt-0.5 text-meta text-fg-subtle">
        {hint}
      </p>
      <div className="mt-2.5">
        {children({
          id: name,
          name,
          "aria-describedby": error ? `${hintId} ${errorId}` : hintId,
          ...(error && { "aria-invalid": true }),
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-warn">
          {error}
        </p>
      )}
    </div>
  );
}
