// Step two: the parts it added, each with a detail of it at full size and one thing Kesai had fixed.
// The command shows once every one of them is open; until then the page says where they stand.
import { button, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { type CSSProperties, useId } from "react";
import { RUN_PARTS } from "../../content/run.ts";
import { track } from "../../lib/track.ts";
import { useCopied } from "../mcp-ui.ts";

const ADD = "npx shadcn@latest add ";

/** Each part's install command, or null while it is in review (src/parts.gen.ts). */
type Installs = Readonly<Record<string, string | null>>;

/** One command for all of them, as the agent ran it, or null while any is still in review. */
function installAll(installs: Installs): string | null {
  const urls: string[] = [];
  for (const { id } of RUN_PARTS) {
    const install = installs[id];
    if (!install) return null;
    urls.push(install.replace(ADD, ""));
  }
  return ADD + urls.join(" ");
}

export function Installed({ installs }: { installs: Installs }) {
  const uid = useId();
  const { copied, copy } = useCopied();
  const command = installAll(installs);
  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section">
      <div className="page-split">
        <h2 id={`${uid}-title`} className="page-heading">
          Then it installs the parts
        </h2>
        <div>
          <p className="page-lede">
            Umami's own code, MIT licensed, with its accessibility already fixed.
            {!command && " Each part opens for install once a person has reviewed it."}
          </p>
          {command && (
            <button
              type="button"
              className={button("secondary", "md", "mt-5")}
              title={command}
              onClick={() => {
                copy("all", command, "Install command copied");
                track("copy_part", { part: "run", placement: "design" });
              }}
            >
              {copied && <Icon name="check" size={15} />}
              <span aria-live="polite">{copied ? "Copied" : "Copy command"}</span>
            </button>
          )}
        </div>
      </div>
      <ul className="run-parts">
        {RUN_PARTS.map((p) => {
          const [site, part] = p.id.split("/") as [string, string];
          return (
            <li key={p.id}>
              <span
                className="run-detail"
                aria-hidden="true"
                style={
                  { "--x": p.detail[0], "--y": p.detail[1], "--w": p.detail[2] } as CSSProperties
                }
              />
              <h3>
                {installs[p.id] ? (
                  <Link
                    to="/sites/$slug/$part"
                    params={{ slug: site, part }}
                    className="rounded-sm underline decoration-transparent underline-offset-4 transition-colors hover:decoration-current"
                  >
                    {p.name}
                  </Link>
                ) : (
                  p.name
                )}
              </h3>
              <p>{p.fixed}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
