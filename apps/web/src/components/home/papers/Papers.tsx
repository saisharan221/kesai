// What a part comes with, on paper.
import { Receipt } from "./Receipt.tsx";

export function Papers() {
  return (
    <section className="frame papers" aria-labelledby="papers-title">
      <div>
        <h2 id="papers-title" className="section-heading">
          It comes with its papers
        </h2>
        <p className="section-lede">
          The licence, where the code is from, and what was fixed. Print them for any of these
          parts.
        </p>
      </div>
      <Receipt />
    </section>
  );
}
