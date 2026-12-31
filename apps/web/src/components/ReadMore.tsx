// The link at the end of an answer, wherever its question is listed.
import { Link } from "@tanstack/react-router";
import type { QA } from "../content/faq.ts";

export function ReadMore({ more, className }: { more: QA["more"]; className?: string }) {
  if (!more) return null;
  const { label, ...page } = more;
  return (
    <>
      {" "}
      <Link {...page} className={className}>
        {label}
      </Link>
    </>
  );
}
