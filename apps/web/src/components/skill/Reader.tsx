// The whole skill, readable before anyone adds it: its files on the left, the one being read on the
// right. The text is the file's own (content/skill-files.json); only its Markdown is typeset.
import { cn } from "@cc/ui";
import { type ReactNode, useId, useRef, useState } from "react";
import SKILL_FILES from "../../content/skill-files.json" with { type: "json" };
import { SKILL_FILE_NOTES } from "../../content/skill-page.ts";
import { site } from "../../lib/site.ts";
import { type Block, parseSkillText, spans } from "../../lib/skill-text.ts";
import { Choice } from "../Choice.tsx";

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
      <h2 id={`${uid}-title`} className="section-heading">
        Read it before you add it
      </h2>
      <p className="section-lede">
        Three Markdown files and no scripts. This is everything your agent gets.
      </p>
      <div className="skill-reader">
        <ul className="choices skill-files" aria-label="Files in the skill">
          {SKILL_FILES.map((f) => (
            <Choice
              key={f.path}
              name={nameOf(f.path)}
              lesson={SKILL_FILE_NOTES[f.path]}
              chosen={f.path === file.path}
              onChoose={() => {
                setPath(f.path);
                page.current?.scrollTo({ top: 0 });
              }}
            />
          ))}
        </ul>
        <section
          ref={page}
          id={`${uid}-file`}
          aria-label={nameOf(file.path)}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scroll area needs the keyboard too
          tabIndex={0}
          className="skill-page runs-out"
        >
          {/* A copy of the file, so Kesai's own check leaves it out: it isn't the page's text. */}
          <div className="skill-text" data-kesai-reproduction={nameOf(file.path)}>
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
