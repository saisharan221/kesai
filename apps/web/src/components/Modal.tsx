// A panel over the dimmed page, on the browser's own <dialog>: nothing behind it can be reached,
// Escape and a click beside the panel close it, and focus goes back to what opened it.
import { cn } from "@cc/ui";
import { type ReactNode, useLayoutEffect, useRef } from "react";

interface ModalProps {
  /** Its name for screen readers. */
  label: string;
  onClose: () => void;
  /** Where the panel sits: `justify-*` and `items-*`, and its distance from the edges. */
  place: string;
  /** The panel's width. */
  className: string;
  children: ReactNode;
}

/** Mounted is open. */
export function Modal({ label, onClose, place, className, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  // Before the element leaves the page again, so that closing it can give focus back.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const beside = (e: MouseEvent) => {
      if (e.target === dialog) close.current();
    };
    dialog.addEventListener("click", beside);
    dialog.showModal();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      dialog.removeEventListener("click", beside);
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cn(
        "fixed inset-0 flex size-full max-h-none max-w-none bg-scrim text-fg backdrop-blur-sm animate-[fade-in_0.15s_ease]",
        place,
      )}
    >
      <div
        className={cn(
          "w-full rounded-card bg-bg-raised shadow-pop animate-[pop-in_0.22s_var(--ease-out)]",
          className,
        )}
      >
        {children}
      </div>
    </dialog>
  );
}
