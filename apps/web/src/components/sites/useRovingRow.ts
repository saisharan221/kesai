// One tab stop for a row of pressed-state buttons (parts, states): arrow keys move the selection
// and focus, and the selected item scrolls into view when the row overflows. Shared by the part
// chips and the state strip so both rows behave the same.
import { type KeyboardEvent, useEffect, useRef } from "react";

export function useRovingRow<T extends HTMLElement>(
  keys: readonly string[],
  selected: string,
  onSelect: (key: string) => void,
) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const rail = ref.current;
    const on = rail?.querySelector<HTMLElement>(
      '[aria-pressed="true"],[aria-selected="true"],[aria-current="page"]',
    );
    if (!rail || !on) return;
    const left = on.offsetLeft - rail.offsetLeft;
    if (left < rail.scrollLeft || left + on.offsetWidth > rail.scrollLeft + rail.clientWidth) {
      rail.scrollLeft = left - rail.clientWidth / 2 + on.offsetWidth / 2;
    }
  }, [selected]);
  const onKeyDown = (event: KeyboardEvent<T>) => {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : event.key === "Home"
            ? -Infinity
            : event.key === "End"
              ? Infinity
              : 0;
    if (!step || !keys.length) return;
    event.preventDefault();
    const at = keys.indexOf(selected);
    const next =
      step === -Infinity
        ? keys[0]
        : step === Infinity
          ? keys[keys.length - 1]
          : keys[(at + step + keys.length) % keys.length];
    if (next === undefined) return;
    onSelect(next);
    ref.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(next)}"]`)?.focus();
  };
  return { ref, onKeyDown };
}
