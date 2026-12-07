// The main call to action. Kesai's mark is two pills side by side, one picked in cobalt; on hover
// the button fills with a row of those pills rising out of its floor in a loose wave, each with a
// little overshoot, and the label turns white as the fill passes it. Leaving drains them the same
// way. Keyboard focus fills it too; reduced motion gets a plain colour change.
import { button, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";

/** Rise order per pill (×step): uneven, so the fill bubbles up rather than sweeping. */
const ORDER = [2, 0, 3, 1, 4, 0, 2, 3];

export function CompareCta({ className }: { className?: string }) {
  return (
    <Link to="/compare" className={cn(button("primary", "xl"), "cta-fill", className)}>
      <span className="cta-pills" aria-hidden="true">
        {ORDER.map((o, i) => (
          <span key={i} style={{ "--i": i, "--o": o } as React.CSSProperties} />
        ))}
      </span>
      <span className="cta-label">Start comparing</span>
      <span className="cta-arrow" aria-hidden="true">
        <Icon name="arrowRight" size={18} />
      </span>
    </Link>
  );
}
