// Broadcast email rendering, shared by the composer's live preview and the server send, so the
// preview is exactly what people receive. Light, table-free, inline-styled HTML that survives
// Gmail, Outlook and Apple Mail; a plain-text part for everything else.
import { CHANGELOG, type ChangelogEntry, formatChangelogDate } from "../content/changelog.ts";
import { escapeHtml, markdownToText, renderMarkdown } from "./markdown.ts";

export const SEGMENTS = {
  all: "Everyone",
  active: "Active in 30 days",
  new: "Joined in 30 days",
  admins: "Admins only",
} as const;
export type Segment = keyof typeof SEGMENTS;
export const SEGMENT_KEYS = Object.keys(SEGMENTS) as Segment[];

export interface EmailDraft {
  subject: string;
  /** Inbox preview line after the subject. */
  preheader?: string;
  markdown: string;
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const STYLES = {
  p: "margin:0 0 16px;font-size:16px;line-height:26px;color:#3a3f4b",
  h2: "margin:28px 0 12px;font-size:20px;line-height:28px;font-weight:650;color:#14161c",
  h3: "margin:24px 0 8px;font-size:17px;line-height:24px;font-weight:650;color:#14161c",
  ul: "margin:0 0 16px;padding:0 0 0 20px",
  li: "margin:0 0 8px;font-size:16px;line-height:26px;color:#3a3f4b",
  a: "color:#2f5bea;text-decoration:underline",
  strong: "color:#14161c;font-weight:650",
  code: "font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;background:#f0f2f7;border-radius:6px;padding:1px 5px;color:#14161c",
  hr: "border:0;border-top:1px solid #e4e7ee;margin:24px 0",
};

export function renderEmail(
  draft: EmailDraft,
  options: { siteUrl: string; unsubscribeUrl: string },
): { html: string; text: string } {
  const site = options.siteUrl.replace(/\/+$/, "");
  const body = renderMarkdown(draft.markdown, { siteUrl: site, styles: STYLES });
  const preheader = draft.preheader?.trim()
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(draft.preheader.trim())}</div>`
    : "";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${escapeHtml(draft.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f5f8;font-family:${FONT}">
${preheader}
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<a href="${escapeHtml(site)}" style="display:inline-block;font-size:17px;font-weight:700;letter-spacing:-0.02em;color:#14161c;text-decoration:none">Kesai</a>
<div style="margin-top:20px;background:#ffffff;border-radius:16px;padding:32px 28px">
<h1 style="margin:0 0 20px;font-size:24px;line-height:31px;font-weight:700;letter-spacing:-0.02em;color:#14161c">${escapeHtml(draft.subject)}</h1>
${body}
</div>
<p style="margin:20px 4px 0;font-size:13px;line-height:20px;color:#6b7180">You're getting this because you have a Kesai account. <a href="${escapeHtml(options.unsubscribeUrl)}" style="color:#6b7180;text-decoration:underline">Unsubscribe</a> from product updates.</p>
</div></body></html>`;
  const text = [
    draft.subject,
    "",
    markdownToText(draft.markdown, site),
    "",
    "--",
    `Unsubscribe from Kesai product updates: ${options.unsubscribeUrl}`,
  ].join("\n");
  return { html, text };
}

export const BLANK_DRAFT: EmailDraft = {
  subject: "",
  preheader: "",
  markdown: "Hi,\n\n",
};

/** A changelog entry as an email draft: the "Draft user email from entry" bridge. */
export function draftFromChangelog(entry: ChangelogEntry, siteUrl: string): EmailDraft {
  const link = `${siteUrl.replace(/\/+$/, "")}/changelog#${entry.id}`;
  return {
    subject: entry.title,
    preheader: entry.summary.replace(/`/g, ""),
    markdown: [entry.summary, entry.details, `[Read it on the changelog](${link})`].join("\n\n"),
  };
}

/** The latest few changelog entries as one digest email. */
export function digestDraft(siteUrl: string, count = 3): EmailDraft {
  const entries = CHANGELOG.slice(0, count);
  const site = siteUrl.replace(/\/+$/, "");
  return {
    subject: "What's new in Kesai",
    preheader: entries.map((e) => e.title).join(", "),
    markdown: [
      "Here's what shipped recently.",
      ...entries.map(
        (e) =>
          `## ${e.title}\n\n${e.summary} [More](${site}/changelog#${e.id}), ${formatChangelogDate(e.date)}.`,
      ),
      `Everything else is on the [changelog](${site}/changelog).`,
    ].join("\n\n"),
  };
}
