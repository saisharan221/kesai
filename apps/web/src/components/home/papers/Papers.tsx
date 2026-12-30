// Two things of paper beside each other: what a part comes with, and the same part in several
// libraries for whoever is still choosing one.
import { Link } from "@tanstack/react-router";
import { Calendar } from "./Calendar.tsx";
import { Receipt } from "./Receipt.tsx";

export function PapersAndPad() {
  return (
    <div className="frame papers">
      <section aria-labelledby="papers-title">
        <h2 id="papers-title" className="section-heading">
          It comes with its papers
        </h2>
        <p className="section-lede">
          The licence, where the code is from, and what was fixed. Print them for any of these
          parts.
        </p>
        <Receipt />
      </section>
      <section aria-labelledby="pad-title">
        <h2 id="pad-title" className="section-heading">
          Still choosing a library?
        </h2>
        <p className="section-lede">
          One calendar, as four of them draw it. Compare{" "}
          <Link to="/compare/$type" params={{ type: "calendar" }}>
            calendars
          </Link>
          ,{" "}
          <Link to="/compare/$type" params={{ type: "dropdown-menu" }}>
            menus
          </Link>
          ,{" "}
          <Link to="/compare/$type" params={{ type: "chart" }}>
            charts
          </Link>{" "}
          and{" "}
          <Link to="/compare/$type" params={{ type: "form" }}>
            forms
          </Link>{" "}
          live, side by side.
        </p>
        <Calendar />
      </section>
    </div>
  );
}
