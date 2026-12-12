import { button, Icon } from "@cc/ui";
import { type DocSegment, slugify, splitFences } from "../../content/docs.ts";
import { renderMarkdown } from "../../lib/markdown.ts";
import { copyText } from "../../lib/store.ts";

function stripTags(input: string): string {
  let out = "";
  let inTag = false;
  for (const ch of input) {
    if (ch === "<") inTag = true;
    else if (ch === ">") inTag = false;
    else if (!inTag) out += ch;
  }
  return out;
}

/** Give every `<h2>` the same id as the on-page outline, so the outline links land. */
function withHeadingIds(html: string): string {
  return html.replace(/<h2>(.*?)<\/h2>/g, (_m, inner: string) => {
    const text = stripTags(inner);
    return `<h2 id="${slugify(text)}">${inner}</h2>`;
  });
}

export function CodeBlock({ lang, code }: { lang: string; code: string }) {
  return (
    <figure className="my-6 rounded-tile bg-stage shadow-tile">
      <figcaption className="flex items-center justify-end gap-1 px-2 pt-2">
        <span className="font-mono text-meta text-fg-muted">{lang}</span>
        <button
          type="button"
          className={button("ghost", "sm")}
          onClick={() => copyText(code, "Copied")}
          aria-label={`Copy ${lang} snippet`}
        >
          <Icon name="copy" size={14} />
          Copy
        </button>
      </figcaption>
      <pre className="overflow-x-auto px-4 pb-4 font-mono text-caption leading-6 text-fg">
        <code>{code}</code>
      </pre>
    </figure>
  );
}

export function Markdown({ source, siteUrl = "" }: { source: string; siteUrl?: string }) {
  return (
    <>
      {splitFences(source).map((segment: DocSegment, i) =>
        segment.kind === "code" ? (
          <CodeBlock key={i} lang={segment.lang} code={segment.code} />
        ) : (
          <div
            key={i}
            className="wp-prose"
            dangerouslySetInnerHTML={{
              __html: withHeadingIds(renderMarkdown(segment.text, { siteUrl })),
            }}
          />
        ),
      )}
    </>
  );
}
