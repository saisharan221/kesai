// Step three: its first try on a phone beside the finished one, and what the check measured on each.
import { TELLS } from "@cc/core/design-playbook";
import { button } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { RUN_FIXES } from "../../content/run.ts";
import { TELLS_PATH } from "../tells/groups.ts";

function Phone({ shot, alt, label }: { shot: string; alt: string; label: string }) {
  return (
    <figure className="run-phone" data-shot={shot}>
      <div className="run-phone-screen">
        {(["dark", "light"] as const).map((theme) => (
          <img
            key={theme}
            src={`/media/run/${shot}-${theme}.webp`}
            alt={alt}
            width={390}
            height={780}
            loading="lazy"
            decoding="async"
            className={theme === "dark" ? "only-dark" : "only-light"}
          />
        ))}
        {shot === "first" && (
          <span className="run-over" aria-hidden="true">
            136px
          </span>
        )}
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export function Checked() {
  const uid = useId();
  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section run-checked">
      <div className="run-checked-copy">
        <h2 id={`${uid}-title`} className="section-heading">
          Last, it checks its own work
        </h2>
        <p className="section-lede">
          The first check found ten things. Eight are fixed. It kept two, and wrote down why.
        </p>
        <table className="run-fixes">
          <thead className="sr-only">
            <tr>
              <th scope="col">Found</th>
              <th scope="col">Now</th>
            </tr>
          </thead>
          <tbody>
            {RUN_FIXES.map((f) => (
              <tr key={f.found}>
                <td>{f.found}</td>
                <td>{f.now}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-6 text-caption leading-relaxed text-fg-muted">
          The check reads sizes, colours and short labels from the page. Your code stays with you.
        </p>
        <Link to={TELLS_PATH} className={button("secondary", "md", "mt-6")}>
          See all {TELLS.length} signs
        </Link>
      </div>
      <div className="run-phones">
        <Phone
          shot="first"
          label="First try"
          alt="The dashboard on a phone, pushed sideways: its left edge is cut off and a strip on the right is empty"
        />
        <Phone
          shot="checked"
          label="After the check"
          alt="The same dashboard fitting the phone, with every number in view"
        />
      </div>
    </section>
  );
}
