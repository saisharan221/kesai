// The whole skill, readable before anyone adds it: its files on the left, the one being read on the
// right. The text is the file's own (content/skill-files.json); only its Markdown is typeset.
import { cn } from "@cc/ui";
import { type ReactNode, useId, useRef, useState } from "react";
import SKILL_FILES from "../../content/skill-files.json" with { type: "json" };
import { SKILL_FILE_NOTES } from "../../content/skill-page.ts";
import { site } from "../../lib/site.ts";
import { type Block, parseSkillText, spans } from "../../lib/skill-text.ts";

const SOURCE = `https://github.com/${site.GITHUB_REPO}/blob/main/skills/kesai`;
const nameOf = (path: string) => path.split("/").at(-1) ?? path;

export function Reader() {
  const uid = useId();
  const [path, setPath] = useState(SKILL_FILES[0]?.path ?? "");
  const page = useRef<HTMLElement>(null);
  const file = SKILL_FILES.find((f) => f.path === path) ?? SKILL_FILES[0];
  if (!file) return null;
  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section">
      <div className="page-split">
        <h2 id={`${uid}-title`} className="page-heading">
          Read it before you add it
        </h2>
        <p className="page-lede">
          Three Markdown files and no scripts. This is everything your agent gets.
        </p>
      </div>
      <div className="skill-reader">
        <ul className="skill-files" aria-label="Files in the skill">
          {SKILL_FILES.map((f) => (
            <li key={f.path}>
              <button
                type="button"
                aria-current={f.path === file.path || undefined}
                aria-controls={`${uid}-file`}
                className="skill-file"
                onClick={() => {
                  setPath(f.path);
                  page.current?.scrollTo({ top: 0 });
                }}
              >
                <span className="block font-medium">{nameOf(f.path)}</span>
                <span className="block text-meta text-fg-muted">{SKILL_FILE_NOTES[f.path]}</span>
              </button>
            </li>
          ))}
        </ul>
        <section
          ref={page}
          id={`${uid}-file`}
          aria-label={nameOf(file.path)}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area needs the keyboard too
          tabIndex={0}
          className="skill-page"
        >
          <div className="skill-text">
            {parseSkillText(file.text).map((block, i) => (
              <TextBlock key={`${file.path}-${i}`} block={block} />
            ))}
            <p className="pt-4">
              <a href={`${SOURCE}/${file.path}`} className="skill-link">
                {nameOf(file.path)} on GitHub
              </a>
            </p>
          </div>
        </section>
      </div>
    </section>
  );
}

function TextBlock({ block }: { block: Block }) {
  switch (block.type) {
    case "meta":
      return (
        <dl className="skill-meta">
          {block.fields.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      );
    case "heading": {
      // The page has its own h1 and h2, so the file's headings start one level under those.
      const Tag = block.level === 1 ? "h3" : block.level === 2 ? "h4" : "h5";
      return <Tag className={`skill-h${block.level}`}>{inline(block.text)}</Tag>;
    }
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag className={cn(block.ordered ? "list-decimal" : "list-disc")}>
          {block.items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </Tag>
      );
    }
    case "note":
      return <p className="text-meta text-fg-subtle">{block.text}</p>;
    default:
      return <p>{inline(block.text)}</p>;
  }
}

function inline(text: string): ReactNode {
  return spans(text).map((span, i) => {
    const key = `${i}-${span.text}`;
    if (span.type === "code") return <code key={key}>{span.text}</code>;
    if (span.type === "strong") return <strong key={key}>{span.text}</strong>;
    if (span.type === "link") {
      return (
        <a key={key} href={span.href} className="skill-link">
          {span.text}
        </a>
      );
    }
    return span.text;
  });
}
