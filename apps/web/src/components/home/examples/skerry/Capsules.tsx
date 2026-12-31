// How full something is, in ten upright capsules: aboard, booked and free, in the same three tones
// as the deck and the chart.
import type { CSSProperties } from "react";

export function Capsules({
  booked,
  aboard,
  seats,
}: {
  booked: number;
  aboard: number;
  seats: number;
}) {
  const upTo = (n: number) => Math.round((n / seats) * 10);
  const [lit, taken] = [upTo(aboard), upTo(booked)];
  return (
    <span className="sk-capsules" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <i
          key={i}
          data-tone={i < lit ? "aboard" : i < taken ? "booked" : "free"}
          style={{ "--c": i } as CSSProperties}
        />
      ))}
    </span>
  );
}
