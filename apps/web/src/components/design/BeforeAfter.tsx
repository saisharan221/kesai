// The proof, full-bleed: the prompt-only build with its tells circled, and a line that wipes to the
// With Kesai build. Both are screenshots of agents' unedited files. What is circled, where, and
// both scores come from design-proof.json (`bun run proof` in tools/design), never typed here.
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { PROOF, PROOF_SHOTS, type ProofMark } from "../../content/design-bench.ts";
import { clampPosition, positionForKey } from "../sites/CompareSlider.tsx";
import { type Box, drawOrder, loopPath, strikePath } from "./pencil.ts";

const PHONE = "(max-width: 639px)";
/** The resting split on wide screens; phones rest at design.css's own value. */
const REST = 54.5;

const failed = (n: number) => `${n} ${n === 1 ? "check" : "checks"} failed`;

type View = "desktop" | "phone";

/** The pencil's words, and where they fit in the build's own empty space (screenshot px). */
const NOTES: Record<
  View,
  Record<string, { x: number; y: number; text: (px: number) => string }>
> = {
  desktop: {
    eyebrow: { x: 458, y: 35, text: (px) => `${px}px eyebrow` },
    "accent-word": { x: 646, y: 78, text: () => "Accent word" },
    "small-label": { x: 614, y: 191, text: (px) => `${px}px too` },
    explainer: { x: 246, y: 389, text: () => "Explains the chart" },
  },
  phone: { eyebrow: { x: 322, y: 33, text: (px) => `${px}px` } },
};

function Marks({ marks, view }: { marks: readonly ProofMark[]; view: View }) {
  const [w, h] = view === "phone" ? [390, 844] : [1440, 900];
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      className={
        view === "phone"
          ? "absolute top-0 left-0 w-full sm:hidden"
          : "absolute top-0 left-0 w-(--shot-w) max-w-none max-sm:hidden"
      }
    >
      {marks.map((m, i) => {
        const boxes = m.lines.map(([x, y, bw, bh]): Box => ({ x, y, w: bw, h: bh }));
        const note = NOTES[view][m.id];
        return (
          <g key={m.id} style={drawOrder(i)}>
            {boxes.map((b) => (
              <path
                key={`${b.x},${b.y}`}
                className="pencil"
                data-draw=""
                pathLength={1}
                strokeWidth={view === "phone" ? 2.5 : 3.5}
                d={m.id === "explainer" ? strikePath(b) : loopPath(b, 11, b.h > 20 ? 1 : 8)}
              />
            ))}
            {note && (
              <text
                x={note.x}
                y={note.y}
                className={`pencil-note fill-accent font-semibold ${view === "desktop" ? "max-lg:hidden" : ""}`}
                fontSize={view === "phone" ? 15 : 18}
              >
                {note.text(m.fontSize)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Shot({
  build,
  alt,
  side,
}: {
  build: keyof typeof PROOF_SHOTS;
  alt: string;
  side: string;
}) {
  const shot = PROOF_SHOTS[build];
  return (
    <picture>
      <source media={PHONE} srcSet={shot.phone} width={780} height={1688} />
      <img
        src={shot.desktop}
        alt={alt}
        width={2880}
        height={1800}
        draggable={false}
        fetchPriority={build === "promptOnly" ? "high" : "auto"}
        className={`absolute top-0 h-auto w-full max-w-none sm:w-(--shot-w) ${side}`}
      />
    </picture>
  );
}

export function BeforeAfter() {
  const [position, setPosition] = useState<number | null>(null);
  const [phone, setPhone] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; offset: number } | null>(null);
  const at = position ?? (phone ? 46 : REST);

  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const on = () => {
      setPhone(mq.matches);
      setPosition(null);
    };
    setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const pointAt = (e: PointerEvent) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return at;
    return phone ? ((e.clientY - r.top) / r.height) * 100 : ((e.clientX - r.left) / r.width) * 100;
  };
  // A mouse can take the line from anywhere; a finger only from the handle, so the page scrolls.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const onHandle = handle.current?.contains(e.target as Node) ?? false;
    if (e.button !== 0 || (!onHandle && e.pointerType !== "mouse")) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    handle.current?.focus({ preventScroll: true });
    const pointer = pointAt(e);
    drag.current = { id: e.pointerId, offset: onHandle && position !== null ? pointer - at : 0 };
    setPosition(clampPosition(pointer - drag.current.offset));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    setPosition(clampPosition(pointAt(e) - drag.current.offset));
  };
  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // On phones the line is horizontal and "more prompt only" is down.
    const key = phone ? ({ ArrowUp: "ArrowDown", ArrowDown: "ArrowUp" }[e.key] ?? e.key) : e.key;
    const next = positionForKey(at, key, e.shiftKey);
    if (next === null) return;
    e.preventDefault();
    setPosition(next);
  };

  const before = `Prompt only, ${failed(PROOF.promptOnly.fails.length)}`;
  const after = `With Kesai, ${failed(PROOF.withKesai.fails.length)}`;

  return (
    <div
      className="proof"
      data-held={position === null ? undefined : ""}
      style={position === null ? undefined : ({ "--split": `${position}%` } as React.CSSProperties)}
    >
      {/* The labels ride on the line: each belongs to the side it sits on. */}
      <div className="relative h-14 overflow-hidden bg-accent text-lg font-semibold text-accent-fg">
        <p className="absolute top-3 whitespace-nowrap max-sm:left-5 sm:right-[calc(100%-var(--split)+1.25rem)]">
          {before}
        </p>
        <p className="absolute top-3 left-[calc(var(--split)+1.25rem)] whitespace-nowrap max-sm:hidden">
          {after}
        </p>
      </div>
      <div
        ref={stage}
        className="relative h-(--stage-h) cursor-ew-resize overflow-hidden bg-white select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <Shot
          build="promptOnly"
          side="left-0"
          alt="The dashboard the model built from the prompt alone: cream paper, a serif headline with one orange italic word, and small grey labels. Kesai's findings are circled."
        />
        <Marks marks={PROOF.marks.desktop} view="desktop" />
        <Marks marks={PROOF.marks.phone} view="phone" />
        <div className="proof-after absolute inset-0 bg-white">
          <Shot
            build="withKesai"
            side="left-0 sm:max-lg:-left-[9%]"
            alt="The dashboard the same model built with Kesai: agents sorted by workload, a Reassign button beside each overloaded one, and first response time as the largest figure."
          />
        </div>
        <div className="proof-line absolute flex items-center justify-center bg-accent text-accent-fg max-sm:h-12 max-sm:justify-between max-sm:px-5 sm:w-1 sm:-translate-x-1/2">
          <p className="text-lg font-semibold whitespace-nowrap sm:hidden">{after}</p>
          <div
            ref={handle}
            role="slider"
            tabIndex={0}
            aria-label="Compare prompt only with Kesai"
            aria-orientation={phone ? "vertical" : "horizontal"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(at)}
            aria-valuetext={`${Math.round(at)}% prompt only`}
            onKeyDown={onKeyDown}
            className="grid size-14 shrink-0 touch-none place-items-center rounded-full bg-accent text-accent-fg focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-accent max-sm:size-12"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="max-sm:rotate-90"
            >
              <path d="m8 7-5 5 5 5m8-10 5 5-5 5" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
