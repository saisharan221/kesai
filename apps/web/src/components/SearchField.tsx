import { cn, Icon, input } from "@cc/ui";
import { type RefObject, useRef } from "react";

/** The field that searches a page or narrows its list. The clear button is ours in every browser. */
export function SearchField({
  label,
  value,
  onChange,
  placeholder = label,
  maxLength,
  large,
  busy,
  boxRef,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  /** For a page that is there to search. */
  large?: boolean;
  /** What was typed is still being looked up. */
  busy?: boolean;
  boxRef?: RefObject<HTMLInputElement | null>;
}) {
  const own = useRef<HTMLInputElement>(null);
  const box = boxRef ?? own;
  return (
    <div className="relative">
      <Icon
        name="search"
        size={16}
        className={cn(
          "pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 transition-colors",
          busy ? "animate-pulse text-accent-ink" : "text-fg-subtle",
        )}
      />
      <input
        ref={box}
        type="search"
        name="q"
        className={cn(
          input,
          "[&::-webkit-search-cancel-button]:hidden",
          large ? "h-12 pr-12 pl-11 text-ui" : "pr-10 pl-10",
        )}
        placeholder={placeholder}
        aria-label={label}
        aria-busy={busy}
        maxLength={maxLength}
        spellCheck={false}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            box.current?.focus();
          }}
          className={cn(
            "tap absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-surface-3 hover:text-fg",
            large ? "right-2 size-8" : "right-1.5 size-7",
          )}
        >
          <Icon name="x" size={14} />
        </button>
      )}
    </div>
  );
}
