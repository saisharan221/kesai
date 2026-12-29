// The site's one switcher: words in a row, the current one on a quiet fill, the same look as
// the links in the header. Arrow keys move, Home and End jump. On a phone the row scrolls sideways
// and keeps the current tab in view.
import { cn } from "@cc/ui";
import { useEffect, useRef } from "react";
import { tabKeys } from "./mcp-ui.ts";

export interface TabItem<T extends string> {
  id: T;
  label: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  onIntent,
  label,
  panelId,
  idPrefix,
  className,
}: {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Pointer or focus on a tab, before it is picked: a chance to load what it will show. */
  onIntent?: (id: T) => void;
  label: string;
  panelId: string;
  idPrefix: string;
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const ids = items.map((i) => i.id);
  useEffect(() => {
    const el = row.current;
    const tab = el?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
    if (!el || !tab || el.scrollWidth <= el.clientWidth) return;
    const left = tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2;
    el.scrollTo({ left, behavior: "smooth" });
  }, [value]);
  return (
    <div
      ref={row}
      role="tablist"
      aria-label={label}
      className={cn(
        "relative flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none]",
        className,
      )}
      onKeyDown={(e) => tabKeys(e, ids, value, onChange)}
    >
      {items.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${idPrefix}-${item.id}`}
            data-tab={item.id}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onPointerEnter={() => onIntent?.(item.id)}
            onFocus={() => onIntent?.(item.id)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-caption font-medium whitespace-nowrap transition-colors duration-150 pointer-coarse:h-11",
              selected ? "bg-surface-2 text-fg" : "text-fg-muted hover:bg-surface hover:text-fg",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
