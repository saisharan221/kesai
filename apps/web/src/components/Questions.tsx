// Plain disclosure lists: the answers are in the page without a script, and the browser does the
// opening. The same questions go to search engines as FAQPage data, from each page's route.
import { Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import type { QA } from "../content/faq.ts";

export function Questions({ items }: { items: readonly QA[] }) {
  const uid = useId();
  return (
    <section aria-labelledby={`${uid}-title`} className="page-section frame">
      <div className="page-questions">
        <h2 id={`${uid}-title`} className="page-heading">
          Questions
        </h2>
        <div className="page-answers">
          {items.map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <Icon name="chevronDown" size={18} />
              </summary>
              <div>
                <p>
                  {item.a}
                  {item.more && (
                    <>
                      {" "}
                      <Link
                        to={item.more.to}
                        className="text-fg underline decoration-fg-subtle underline-offset-4 transition-colors hover:decoration-fg"
                      >
                        {item.more.label}
                      </Link>
                    </>
                  )}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
