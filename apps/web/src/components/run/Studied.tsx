// Step one: the screen it learned from, and Kesai's notes on why that screen works. Pick a note and
// the camera goes to the place it is about, and that piece of the screen comes forward.
import { type CSSProperties, useId, useState } from "react";
import { RUN_NOTES, type RunNote } from "../../content/run.ts";
import { Unbroken } from "../Unbroken.tsx";

const place = ({ box, view, phone }: RunNote) =>
  ({
    "--bx": box[0],
    "--by": box[1],
    "--bw": box[2],
    "--bh": box[3],
    "--wide-x": view[0],
    "--wide-y": view[1],
    "--wide-w": view[2],
    "--phone-x": phone[0],
    "--phone-y": phone[1],
    "--phone-w": phone[2],
  }) as CSSProperties;

export function Studied() {
  const uid = useId();
  const [at, setAt] = useState<RunNote>(RUN_NOTES[0] as RunNote);
  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section run-studied">
      <div className="run-studied-copy">
        <h2 id={`${uid}-title`} className="section-heading">
          First, it studies a real product
        </h2>
        <p className="section-lede">
          <Unbroken>
            Kesai showed it Umami, an open-source analytics app, with notes on why the screen works.
          </Unbroken>
        </p>
      </div>
      <div className="run-camera" style={place(at)}>
        {(["dark", "light"] as const).map((theme) => (
          <img
            key={theme}
            src={`/media/run/umami-${theme}.webp`}
            alt="Umami's overview of one website: a sidebar, five numbers, a bar chart by hour and tables of pages and sources"
            width={1440}
            height={1480}
            loading="lazy"
            decoding="async"
            className={theme === "dark" ? "only-dark" : "only-light"}
          />
        ))}
        {RUN_NOTES.map((n) => (
          <span
            key={n.id}
            className="run-near"
            data-open={n.id === at.id || undefined}
            style={place(n)}
            aria-hidden="true"
          />
        ))}
      </div>
      <ul className="run-notes">
        {RUN_NOTES.map((n) => {
          const open = n.id === at.id;
          return (
            <li key={n.id} data-open={open || undefined}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`${uid}-${n.id}`}
                onClick={() => setAt(n)}
              >
                {n.name}
              </button>
              <div id={`${uid}-${n.id}`} className="run-note" inert={!open}>
                <p>{n.note}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
