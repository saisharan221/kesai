// What one part of the running screen is: what it does, whose it is, and how to add it. The install
// command shows only once the part is published; until then the card says so and offers Kesai itself.
import { button, Icon, iconButton } from "@cc/ui";
import { useEffect, useRef } from "react";
import { track } from "../../lib/track.ts";
import { useCopied } from "../mcp-ui.ts";
import type { PartFacts, ScreenPart } from "./screens.ts";

export function PartCard({
  id,
  part,
  product,
  facts,
  onClose,
}: {
  id: string;
  part: ScreenPart;
  product: string;
  facts: PartFacts | undefined;
  onClose: () => void;
}) {
  const { copied, copy } = useCopied();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const install = facts?.install ?? null;
  return (
    <section id={id} aria-label={part.name} className="home-card">
      <div className="flex items-start justify-between gap-4">
        <h3 className="pt-1.5 text-lg leading-6 font-semibold tracking-[-0.015em]">{part.name}</h3>
        <button
          type="button"
          className={iconButton("ghost", "sm", "-mr-1.5")}
          aria-label="Close"
          onClick={onClose}
        >
          <Icon name="x" size={16} />
        </button>
      </div>
      <p className="mt-1 text-ui text-fg-muted">{part.line}</p>
      <dl className="mt-5 grid gap-2 text-caption">
        <div className="flex justify-between gap-4">
          <dt className="text-fg-muted">Code</dt>
          <dd>{facts?.own ? `${product}'s own` : `Written from scratch, like ${product}'s`}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-fg-muted">Licence</dt>
          <dd>{facts?.licence ?? "MIT"}, free to ship</dd>
        </div>
        {facts && facts.fixes > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-fg-muted">Accessibility</dt>
            <dd>
              {facts.fixes} {facts.fixes === 1 ? "fix" : "fixes"} over the original
            </dd>
          </div>
        )}
      </dl>
      {install ? (
        <button
          type="button"
          className={button("primary", "md", "mt-6 w-full")}
          title={install}
          onClick={() => {
            copy(part.id, install, "Install command copied");
            track("copy_part", { part: part.id, placement: "home_stage" });
          }}
        >
          {copied === part.id && <Icon name="check" size={15} />}
          <span aria-live="polite">{copied === part.id ? "Copied" : "Copy install command"}</span>
        </button>
      ) : (
        <>
          <a href="#mcp" className={button("primary", "md", "mt-6 w-full")}>
            Connect Kesai
          </a>
          <p className="mt-3 text-caption text-fg-muted">
            Still in review. It installs with one command once it is published.
          </p>
        </>
      )}
    </section>
  );
}
