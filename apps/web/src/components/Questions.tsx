// Plain disclosure lists: the answers are in the page without a script, and the browser does the
// opening. Beside each question is a hole in the page, and opening the question opens the hole: the
// answer is under it. The same questions go to search engines as FAQPage data, from each page's route.
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import type { QA } from "../content/faq.ts";
import { site } from "../lib/site.ts";

export function Questions({ items }: { items: readonly QA[] }) {
  const uid = useId();
  return (
    <section aria-labelledby={`${uid}-title`} className="page-section frame">
      <div className="page-questions">
        <div>
          <h2 id={`${uid}-title`} className="page-heading section-heading">
            Questions
          </h2>
          <p className="page-lede section-lede">
            Something else? Look in the <Link to="/docs">docs</Link>, or{" "}
            <a href={`https://github.com/${site.GITHUB_REPO}/issues`}>ask on GitHub</a>.
          </p>
        </div>
        <div className="page-answers">
          {items.map((item, n) => (
            <details key={item.q} open={n === 0}>
              <summary>
                {item.q}
                <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true">
                  <path d="M8 2.5v11M2.5 8h11" />
                </svg>
              </summary>
              <p>
                {item.a}
                {item.more && (
                  <>
                    {" "}
                    <Link to={item.more.to}>{item.more.label}</Link>
                  </>
                )}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
