// The end of the story is the start of yours: connect Kesai, paste the same prompt. The run's own
// record is linked, so nobody has to take the page's word for it.
import { useId } from "react";
import { RUN } from "../../content/run.ts";
import { site } from "../../lib/site.ts";
import { ConnectBar } from "../ConnectBar.tsx";
import { CopyPrompt } from "./Prompted.tsx";

export function Again() {
  const uid = useId();
  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section">
      <div className="run-again theme-dark">
        <img
          src="/media/stage/night.webp"
          alt=""
          width={1824}
          height={1080}
          loading="lazy"
          decoding="async"
          className="page-photo"
        />
        <div>
          <h2 id={`${uid}-title`} className="page-heading">
            Try the same prompt
          </h2>
          <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-white/85">
            The skill teaches your agent the method. The MCP adds the screens, the parts and the
            check.
          </p>
          <div className="mt-6">
            <CopyPrompt variant="secondary" />
          </div>
        </div>
        <ConnectBar placement="design" className="run-again-connect" />
      </div>
      <p className="run-facts">
        {RUN.agent} with {RUN.model}, {RUN.date}, {RUN.price} at list price.{" "}
        <a href={`https://github.com/${site.GITHUB_REPO}/${RUN.record}`}>
          See everything from the run
        </a>
      </p>
    </section>
  );
}
