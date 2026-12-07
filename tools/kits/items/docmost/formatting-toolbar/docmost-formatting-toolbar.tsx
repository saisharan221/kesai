import {
  AlignLeft,
  Bold,
  ChevronDown,
  CodeXml,
  Italic,
  Link,
  MessageSquareText,
  Strikethrough,
  Underline,
} from "lucide-react";
import * as React from "react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Floating formatting toolbar: a named toolbar with one Tab stop; Left/Right move between buttons.
// Bold, Italic, Underline, Strike and Code are toggles (aria-pressed).
//
//   <FormattingToolbar />
//   <FormattingToolbar value={marks} onValueChange={setMarks} onAction={run} />

const LIGHT = `--kdf-bg:#fff;--kdf-border:#e9ecef;--kdf-text:#37352f;--kdf-hover:#f1f3f5;--kdf-on:#e7f0fb;--kdf-ring:#1c7ed6;--kdf-tip:#212529;--kdf-tiptext:#fff;`;
const DARK = `--kdf-bg:#2e2e2e;--kdf-border:#424242;--kdf-text:#c9c9c9;--kdf-hover:#3b3b3b;--kdf-on:#1d3552;--kdf-ring:#4dabf7;--kdf-tip:#e9ecef;--kdf-tiptext:#000;`;
const CSS = `
.kdf {${LIGHT} font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased; box-sizing: border-box; }
.kdf *, .kdf *::before { box-sizing: border-box; }
.dark .kdf {${DARK}}
@media (prefers-color-scheme: dark) { :root:not(.light):not(.dark) .kdf {${DARK}} }
.kdf { display: inline-flex; align-items: center; width: 431px; height: 36px; padding: 3px; background: var(--kdf-bg); border: 1px solid var(--kdf-border); border-radius: 8px; box-shadow: 0 4px 16px rgba(15,23,42,.08); color: var(--kdf-text); }
.kdf button { position: relative; flex: none; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 28px; margin: 0; padding: 0; border: 0; border-radius: 6px; background: none; color: inherit; font: inherit; cursor: pointer; outline: none; }
.kdf svg { stroke-width: 1.8; translate: 1px 0; }
.kdf button:hover { background: var(--kdf-hover); }
.kdf button[aria-pressed="true"] { background: var(--kdf-on); }
.kdf button:focus-visible { outline: 2px solid var(--kdf-ring); outline-offset: -2px; }
.kdf button:hover::after, .kdf button:focus-visible::after { content: attr(data-tip); position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); padding: 4px 8px; border-radius: 4px; background: var(--kdf-tip); color: var(--kdf-tiptext); font-size: 14px; line-height: 20px; white-space: nowrap; pointer-events: none; }
.kdf button.kdf-turn { width: 110px; justify-content: space-between; padding: 0 9px 0 8px; font-size: 14px; line-height: 14px; font-weight: 600; }
.kdf button.kdf-menu { width: 50px; gap: 10px; justify-content: flex-start; padding-left: 2px; }
.kdf button.kdf-colour { width: 53px; gap: 10px; justify-content: flex-start; padding-left: 9px; }
.kdf-a { display: flex; flex-direction: column; align-items: center; width: 14px; font-size: 16px; line-height: 16px; font-weight: 500; }
.kdf-a::after { content: ""; width: 14px; height: 3px; border-radius: 1px; background: currentColor; }
`;
const KitStyles = () => (
  <style href="kesai-docmost-formatting-toolbar" precedence="medium">
    {CSS}
  </style>
);

export type Mark = "bold" | "italic" | "underline" | "strike" | "code";
export type ToolbarAction = "turn-into" | "align" | "colour" | "link" | "comment";

export interface FormattingToolbarProps {
  value?: Mark[];
  defaultValue?: Mark[];
  onValueChange?: (marks: Mark[]) => void;
  /** The buttons that open something of your own. */
  onAction?: (action: ToolbarAction) => void;
  blockType?: string;
  label?: string;
}

const MARKS = [
  ["bold", "Bold", Bold],
  ["italic", "Italic", Italic],
  ["underline", "Underline", Underline],
  ["strike", "Strike", Strikethrough],
  ["code", "Code", CodeXml],
] as const;

export function FormattingToolbar({
  value,
  defaultValue = [],
  onValueChange,
  onAction,
  blockType = "Bullet List",
  label = "Text formatting",
}: FormattingToolbarProps) {
  const [inner, setInner] = React.useState<Mark[]>(defaultValue);
  const marks = value ?? inner;
  const [stop, setStop] = React.useState(0);
  const ref = React.useRef<HTMLDivElement>(null);

  const flip = (mark: Mark) => {
    const next = marks.includes(mark) ? marks.filter((m) => m !== mark) : [...marks, mark];
    setInner(next);
    onValueChange?.(next);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const all = [...(ref.current?.querySelectorAll("button") ?? [])];
    const at = all.indexOf(e.target as HTMLButtonElement);
    const to =
      e.key === "ArrowRight"
        ? (at + 1) % all.length
        : e.key === "ArrowLeft"
          ? (at - 1 + all.length) % all.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? all.length - 1
              : -1;
    if (at < 0 || to < 0) return;
    e.preventDefault();
    setStop(to);
    all[to]?.focus();
  };

  const item = (index: number, name: string) => ({
    type: "button" as const,
    tabIndex: index === stop ? 0 : -1,
    "aria-label": name,
    "data-tip": name,
    "data-kesai-item": "",
    onFocus: () => setStop(index),
  });

  return (
    <>
      <KitStyles />
      <div
        ref={ref}
        role="toolbar"
        aria-label={label}
        data-kesai-part="formatting-toolbar"
        className="kdf"
        onKeyDown={onKeyDown}
      >
        <button
          {...item(0, `Turn into: ${blockType}`)}
          className="kdf-turn"
          onClick={() => onAction?.("turn-into")}
        >
          {blockType}
          <ChevronDown size={16} />
        </button>
        <button {...item(1, "Text align")} className="kdf-menu" onClick={() => onAction?.("align")}>
          <AlignLeft size={15} />
          <ChevronDown size={16} />
        </button>
        {MARKS.map(([mark, name, Icon], i) => (
          <button
            key={mark}
            {...item(i + 2, name)}
            aria-pressed={marks.includes(mark)}
            data-kesai-target={mark === "bold" ? "hover" : undefined}
            onClick={() => flip(mark)}
          >
            <Icon size={16} />
          </button>
        ))}
        <button
          {...item(7, "Text colour")}
          className="kdf-colour"
          onClick={() => onAction?.("colour")}
        >
          <span className="kdf-a" aria-hidden="true">
            A
          </span>
          <ChevronDown size={16} />
        </button>
        <button {...item(8, "Link")} onClick={() => onAction?.("link")}>
          <Link size={16} />
        </button>
        <button {...item(9, "Comment")} onClick={() => onAction?.("comment")}>
          <MessageSquareText size={16} />
        </button>
      </div>
    </>
  );
}

export default FormattingToolbar;
