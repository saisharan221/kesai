// A deliberately small Markdown subset for changelog entries and broadcast emails: headings
// (##, ###), paragraphs, `-` lists, **bold**, _italic_, `code`, [links](https://…) and `---`.
// Everything is HTML-escaped first, and only http(s), mailto and site-relative links survive, so
// the output is safe to inject and renders the same in a browser and an email client.

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch);
}

export function safeHref(raw: string, siteUrl = ""): string | null {
  const href = raw.trim();
  if (href.startsWith("/") && !href.startsWith("//"))
    return `${siteUrl.replace(/\/+$/, "")}${href}`;
  return /^(https?:\/\/|mailto:)/i.test(href) ? href : null;
}

export interface MarkdownStyles {
  /** Inline `style` attributes per tag, for email clients that ignore <style>. */
  [tag: string]: string | undefined;
}

function attr(styles: MarkdownStyles | undefined, tag: string): string {
  const style = styles?.[tag];
  return style ? ` style="${escapeHtml(style)}"` : "";
}

function inline(text: string, siteUrl: string, styles?: MarkdownStyles): string {
  // Code spans first so their contents are never formatted.
  const parts = escapeHtml(text).split(/(`[^`]+`)/g);
  return parts
    .map((part) => {
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return `<code${attr(styles, "code")}>${part.slice(1, -1)}</code>`;
      }
      return part
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => {
          const safe = safeHref(href.replace(/&amp;/g, "&"), siteUrl);
          return safe ? `<a href="${escapeHtml(safe)}"${attr(styles, "a")}>${label}</a>` : label;
        })
        .replace(/\*\*([^*]+)\*\*/g, `<strong${attr(styles, "strong")}>$1</strong>`)
        .replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");
    })
    .join("");
}

/**
 * Markdown subset → HTML. `styles` inlines per-tag CSS (used for email). `headingId` gives each
 * `##` an id computed from its source text, so anchors never depend on parsing the output.
 */
export function renderMarkdown(
  source: string,
  options: {
    siteUrl?: string;
    styles?: MarkdownStyles;
    headingId?: (text: string) => string;
  } = {},
): string {
  const siteUrl = options.siteUrl ?? "";
  const { styles } = options;
  const out: string[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length) {
      out.push(`<p${attr(styles, "p")}>${inline(paragraph.join(" "), siteUrl, styles)}</p>`);
      paragraph = [];
    }
    if (list.length) {
      const items = list.map(
        (item) => `<li${attr(styles, "li")}>${inline(item, siteUrl, styles)}</li>`,
      );
      out.push(`<ul${attr(styles, "ul")}>${items.join("")}</ul>`);
      list = [];
    }
  };

  for (const raw of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    if (!line.trim()) {
      flush();
    } else if (/^-{3,}$/.test(line.trim())) {
      flush();
      out.push(`<hr${attr(styles, "hr")}>`);
    } else if (heading?.[1] && heading[2]) {
      flush();
      const tag = heading[1].length === 2 ? "h2" : "h3";
      const id =
        tag === "h2" && options.headingId
          ? ` id="${escapeHtml(options.headingId(heading[2]))}"`
          : "";
      out.push(`<${tag}${id}${attr(styles, tag)}>${inline(heading[2], siteUrl, styles)}</${tag}>`);
    } else if (bullet?.[1]) {
      if (paragraph.length) flush();
      list.push(bullet[1]);
    } else {
      if (list.length) flush();
      paragraph.push(line.trim());
    }
  }
  flush();
  return out.join("\n");
}

/** Plain-text alternative for email: links become `label (url)`, markers are dropped. */
export function markdownToText(source: string, siteUrl = ""): string {
  return source
    .replace(/\r\n?/g, "\n")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => {
      const safe = safeHref(href, siteUrl);
      return safe ? `${label} (${safe})` : label;
    })
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{2,3}\s+/gm, "")
    .replace(/^\s*\*\s+/gm, "- ")
    .trim();
}
