// The landing's two calls to action. Both fill with Kesai's fused pills on hover (GooFill):
// cobalt for the main action, silver for the secondary one.
import { button, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useGooFill } from "./GooFill.tsx";

export function CompareCta({ className }: { className?: string }) {
  const { ref, layer } = useGooFill<HTMLAnchorElement>();
  return (
    <Link
      ref={ref}
      to="/compare"
      className={cn(button("primary", "xl"), "goo-fill", className)}
      data-tone="cobalt"
    >
      {layer}
      <span className="goo-label">Start comparing</span>
      <span className="goo-arrow" aria-hidden="true">
        <Icon name="arrowRight" size={18} />
      </span>
    </Link>
  );
}

export function BrowseCta({ className }: { className?: string }) {
  const { ref, layer } = useGooFill<HTMLAnchorElement>({ tone: "silver" });
  return (
    <Link
      ref={ref}
      to="/libraries"
      className={cn(button("secondary", "xl"), "goo-fill", className)}
      data-tone="silver"
    >
      {layer}
      <span className="goo-label">Browse libraries</span>
    </Link>
  );
}
