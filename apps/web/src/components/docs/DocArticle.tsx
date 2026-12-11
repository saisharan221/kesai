import { button, Icon } from "@cc/ui";
import { type DocSegment, slugify, splitFences } from "../../content/docs.ts";
import { renderMarkdown } from "../../lib/markdown.ts";
import { copyText } from "../../lib/store.ts";

/** Give every `<h2>` the same id as the on-page outline, so the outline links land. */
function withHeadingIds(html: string): string {
  return html.replace(/<h2>(.*?)<\/h2>/g, (_m, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "");
    return `<h2 id="${slugify(text)}">${inner}</h2>`;
  });
}

export function CodeBlock({ lang, code }: { lang: string; code: string }) {
  return (
    <figure className="relative my-6 rounded-tile bg-stage shadow-tile">
      <pre className="overflow-x-auto py-4 pr-28 pl-4 font-mono text-[0.8125rem] leading-6 text-fg">
        <code>{code}</code>
      </pre>
      <figcaption className="absolute top-2 right-2 flex items-center gap-1">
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
