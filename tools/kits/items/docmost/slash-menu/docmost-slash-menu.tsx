import {
  Code,
  Heading1,
  Heading2,
  Heading3,
  Image,
  Info,
  List,
  ListOrdered,
  type LucideIcon,
  Minus,
  Quote,
  SquareCheck,
  Table,
  Type,
} from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Slash command menu: an editor line and the block menu that opens when "/" is typed on it.
// Built from a written spec as a combobox (the line) with a grouped listbox.
//
//   <SlashMenu />                         the line and its menu
//   <SlashMenu defaultValue="/" />        open from the start
//
// Running a command clears the line, dispatches a bubbling `kesai:run` CustomEvent
// ({ detail: { value: command.id } }) and calls `onRun`.
//
// Keyboard: "/" opens (as does pressing the empty line); Arrow Up/Down move (wrapping); Enter runs; Escape closes, focus stays on
// the line; typing filters by name. Styles are scoped to `.kdsm`; dark follows `.dark` on <html>.
import * as React from "react";

export interface SlashCommand {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  group: string;
}

const row = (id: string, label: string, description: string, icon: LucideIcon): SlashCommand => ({
  id,
  label,
  description,
  icon,
  group: "basic",
});

export const DEFAULT_COMMANDS: SlashCommand[] = [
  row("text", "Text", "Just start typing with plain text.", Type),
  row("todo", "To-do list", "Track tasks with a to-do list.", SquareCheck),
  row("h1", "Heading 1", "Big section heading.", Heading1),
  row("h2", "Heading 2", "Medium section heading.", Heading2),
  row("h3", "Heading 3", "Small section heading.", Heading3),
  row("bullet", "Bullet list", "Create a simple bullet list.", List),
  row("numbered", "Numbered list", "Create a list with numbering.", ListOrdered),
  row("quote", "Quote", "Set a passage apart.", Quote),
  row("code", "Code block", "Show code in a fixed-width block.", Code),
  row("divider", "Divider", "Separate two sections with a line.", Minus),
  row("callout", "Callout", "Make a note stand out.", Info),
  row("table", "Table", "Lay data out in rows and columns.", Table),
  row("image", "Image", "Add a picture from your device.", Image),
];

const DARK = `
  color-scheme: dark;
  --kdsm-bg: #242424; --kdsm-border: #424242; --kdsm-tile: #2e2e2e; --kdsm-tile-border: #424242;
  --kdsm-text: #c9c9c9; --kdsm-icon: #fff; --kdsm-muted: #8e8e8e; --kdsm-desc: #9fa1a6;
  --kdsm-highlight: rgba(134, 142, 150, 0.15);`;

const CSS = `
.kdsm {
  --kdsm-bg: #fff; --kdsm-border: #dee2e6; --kdsm-tile: #fff; --kdsm-tile-border: #ced4da;
  --kdsm-text: #000; --kdsm-icon: #000; --kdsm-muted: #4b5563; --kdsm-desc: #4b5563;
  --kdsm-highlight: #e9ecef;
  width: 292px; max-width: 100%; position: relative;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased; color: var(--kdsm-text);
}
.dark .kdsm {${DARK}}
.kdsm * { box-sizing: border-box; }
.kdsm-line {
  display: block; width: 100%; height: 24px; padding: 0; margin: 0 0 1px; border: 0; outline: 0;
  background: transparent; color: inherit; font-family: inherit; font-size: 16px; line-height: 24px;
}
.kdsm-line::placeholder { color: var(--kdsm-muted); }
.kdsm-menu {
  position: absolute; top: 25px; left: 0; width: 292px; max-width: 100%; height: 372px;
  overflow-y: auto; scrollbar-width: none; padding: 10px; z-index: 50;
  background: var(--kdsm-bg); border: 1px solid var(--kdsm-border); border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0,0,0,.05), 0 20px 25px -5px rgba(0,0,0,.05), 0 10px 10px -5px rgba(0,0,0,.04);
}
.kdsm-head {
  font-size: 16px; line-height: 24.8px; font-weight: 500; text-transform: capitalize;
  color: var(--kdsm-muted); margin-bottom: 4px; scroll-margin-top: 10px;
}
.kdsm-item {
  display: flex; align-items: center; gap: 16px; padding: 4px; margin-bottom: 2px;
  border-radius: 4px; cursor: pointer; scroll-margin: 10px;
}
.kdsm-item[aria-selected="true"] { background: var(--kdsm-highlight); }
.kdsm-tile {
  display: grid; place-items: center; flex: none; width: 28px; height: 28px; border-radius: 4px;
  background: var(--kdsm-tile); border: 1px solid var(--kdsm-tile-border); color: var(--kdsm-icon);
}
.kdsm-name { display: block; font-size: 14px; line-height: 20.3px; font-weight: 500; }
.kdsm-desc { display: block; font-size: 12px; line-height: 16.8px; color: var(--kdsm-desc); }
`;

export interface SlashMenuProps {
  commands?: SlashCommand[];
  defaultValue?: string;
  onRun?: (command: SlashCommand) => void;
  className?: string;
}

export function SlashMenu({
  commands = DEFAULT_COMMANDS,
  defaultValue = "",
  onRun,
  className,
}: SlashMenuProps) {
  const [value, setValue] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(defaultValue.startsWith("/"));
  const [active, setActive] = React.useState(0);
  const line = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const id = React.useId();

  const query = value.replace(/^\//, "").trim().toLowerCase();
  const matches = commands.filter((c) => c.label.toLowerCase().includes(query));
  const shown = open && matches.length > 0;
  const current = Math.min(active, matches.length - 1);
  const groups = [...new Set(matches.map((c) => c.group))];
  const optionId = (c: SlashCommand) => `${id}-${c.id}`;

  // Escape closes it even when focus has left the line.
  React.useEffect(() => {
    if (!shown) return;
    const onEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      line.current?.focus();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [shown]);

  const move = (next: number) => {
    setActive(next);
    const c = matches[next];
    if (!c) return;
    // The first row also brings its group heading back into view.
    if (next === 0) list.current?.scrollTo({ top: 0 });
    else document.getElementById(optionId(c))?.scrollIntoView({ block: "nearest" });
  };

  const run = (c: SlashCommand) => {
    setOpen(false);
    setValue("");
    setActive(0);
    line.current?.focus();
    line.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: c.id } }),
    );
    onRun?.(c);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // "/" on an empty line, or on a line whose menu was dismissed, opens the menu afresh.
    if (e.key === "/" && !shown && (value === "" || value.startsWith("/"))) {
      e.preventDefault();
      setValue("/");
      setActive(0);
      setOpen(true);
      return;
    }
    if (!shown) return;
    const n = matches.length;
    if (e.key === "ArrowDown") move((current + 1) % n);
    else if (e.key === "ArrowUp") move((current - 1 + n) % n);
    else if (e.key === "Enter") run(matches[current] as SlashCommand);
    else return;
    e.preventDefault();
  };

  return (
    <div className={`kdsm${className ? ` ${className}` : ""}`}>
      <style href="kesai-docmost-slash-menu" precedence="medium">
        {CSS}
      </style>
      <input
        ref={line}
        className="kdsm-line"
        role="combobox"
        aria-label="Editor line"
        aria-expanded={shown}
        aria-controls={shown ? id : undefined}
        aria-autocomplete="list"
        aria-activedescendant={shown ? optionId(matches[current] as SlashCommand) : undefined}
        placeholder="Type / for commands"
        autoComplete="off"
        spellCheck={false}
        data-kesai-trigger
        data-kesai-input={shown || undefined}
        data-kesai-open-key="/"
        value={value}
        onKeyDown={onKeyDown}
        // Pressing an empty line (or one still holding "/") brings the menu up too.
        onClick={() => {
          if (shown || (value !== "" && !value.startsWith("/"))) return;
          setValue("/");
          setActive(0);
          setOpen(true);
        }}
        onChange={(e) => {
          let next = e.target.value;
          if (open && next && !next.startsWith("/")) next = `/${next}`;
          setValue(next);
          setActive(0);
          setOpen(next.startsWith("/"));
          list.current?.scrollTo({ top: 0 });
        }}
      />
      {shown && (
        <div
          ref={list}
          id={id}
          role="listbox"
          aria-label="Blocks"
          tabIndex={-1}
          className="kdsm-menu"
          data-kesai-part="slash-menu"
          // Focus stays on the line.
          onMouseDown={(e) => e.preventDefault()}
        >
          {groups.map((group) => (
            // biome-ignore lint/a11y/useSemanticElements: a listbox group, not a fieldset
            <div key={group} role="group" aria-labelledby={`${id}-group-${group}`}>
              <div id={`${id}-group-${group}`} role="presentation" className="kdsm-head">
                {group}
              </div>
              {matches
                .filter((c) => c.group === group)
                .map((c) => {
                  const i = matches.indexOf(c);
                  return (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: the line's onKeyDown runs rows
                    <div
                      key={c.id}
                      id={optionId(c)}
                      role="option"
                      tabIndex={-1}
                      aria-selected={i === current}
                      className="kdsm-item"
                      data-kesai-item
                      onPointerMove={() => setActive(i)}
                      onClick={() => run(c)}
                    >
                      <span className="kdsm-tile">
                        <c.icon aria-hidden size={18} />
                      </span>
                      <span>
                        <span className="kdsm-name">{c.label}</span>
                        <span className="kdsm-desc">{c.description}</span>
                      </span>
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
