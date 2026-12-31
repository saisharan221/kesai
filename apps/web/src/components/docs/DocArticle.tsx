import { button, Icon } from "@cc/ui";
import { type DocSegment, slugify, splitFences } from "../../content/docs.ts";
import { renderMarkdown } from "../../lib/markdown.ts";
import { copyText } from "../../lib/store.ts";
import { snippetEvent, track } from "../../lib/track.ts";

export function CodeBlock({ lang, code }: { lang: string; code: string }) {
  return (
    <figure className="my-6 rounded-tile bg-stage shadow-tile">
      <figcaption className="flex items-center justify-end gap-1 px-2 pt-2">
        <span className="font-mono text-meta text-fg-muted">{lang}</span>
        <button
          type="button"
          className={button("ghost", "sm")}
          onClick={() => {
            copyText(code, "Copied");
            const event = snippetEvent(code);
            if (event) track(event, { placement: "docs" });
          }}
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
              // Same `slugify` of the same `##` text as the on-page outline, so its links land.
              __html: renderMarkdown(segment.text, { siteUrl, headingId: slugify }),
            }}
          />
        ),
      )}
    </>
  );
}
