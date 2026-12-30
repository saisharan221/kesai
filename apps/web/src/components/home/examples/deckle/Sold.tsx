// What came in today, as one large number, and the prints it came from: every bar is cut from the
// print it counts.
import type { CSSProperties } from "react";
import { BEST, CHANGE, euros, PRINTS, SOLD } from "./data.ts";

const most = BEST[0].sold;

export function Sold() {
  return (
    <section aria-labelledby="dk-sold" className="dk-part dk-sold ex-part" data-lands={3}>
      <h3 id="dk-sold" className="dk-title">
        Sold today
      </h3>
      <p className="dk-figure">
        {euros(SOLD.today)}
        <span className="dk-change">
          <span className="sr-only">up </span>+{CHANGE}%
        </span>
      </p>
      <p className="dk-title dk-week">Most sold this week</p>
      <ul>
        {BEST.map((b, i) => (
          <li key={b.print} style={{ "--i": i } as CSSProperties}>
            <span>{PRINTS[b.print]}</span>
            <span
              className="dk-bar"
              style={{
                width: `${(b.sold / most) * 100}%`,
                backgroundImage: `url(/media/home/prints/${b.print}.webp)`,
              }}
            />
            <span className="dk-count">{b.sold}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
