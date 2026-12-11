import { button } from "@cc/ui";
import { createFileRoute } from "@tanstack/react-router";

interface Search {
  u?: string;
  t?: string;
  done?: boolean;
}

/** The page behind the footer link in every broadcast. GET never unsubscribes (link scanners). */
export const Route = createFileRoute("/email/unsubscribe")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s.u === "string" ? { u: s.u.slice(0, 64) } : {}),
    ...(typeof s.t === "string" ? { t: s.t.slice(0, 64) } : {}),
    ...(s.done ? { done: true } : {}),
  }),
  head: () => ({
    meta: [{ title: "Unsubscribe, Kesai" }, { name: "robots", content: "noindex" }],
  }),
  component: Unsubscribe,
});

function Unsubscribe() {
  const { u, t, done } = Route.useSearch();
  return (
    <div className="frame flex min-h-[60vh] items-center py-20">
      <div className="max-w-md">
        <h1 className="text-4xl leading-tight font-medium tracking-[-0.04em] text-fg">
          {done ? "You're unsubscribed" : "Unsubscribe from Kesai updates?"}
        </h1>
        <p className="mt-4 text-base text-fg-muted">
          {done
            ? "You won't get product update emails any more. Account emails, like sign-in codes, still arrive."
            : u && t
              ? "You'll stop getting product update emails. Account emails, like sign-in codes, still arrive."
              : "This link is missing its details. Use the unsubscribe link from the email itself."}
        </p>
        {!done && u && t ? (
          <form method="post" action="/api/email/unsubscribe" className="mt-8">
            <input type="hidden" name="u" value={u} />
            <input type="hidden" name="t" value={t} />
            <button type="submit" className={button("primary", "lg")}>
              Unsubscribe
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
