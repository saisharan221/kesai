import { Badge } from "@cc/ui";
import tools from "../../content/mcp-tools.json" with { type: "json" };

interface ToolParam {
  name: string;
  type: string;
  required: boolean;
  description: string;
  default?: unknown;
  values?: string[];
}

interface Tool {
  name: string;
  title: string;
  description: string;
  readOnly: boolean;
  params: ToolParam[];
}

const TOOLS = tools as Tool[];

export function ToolReference() {
  return (
    <div className="mt-10 space-y-12">
      <ul className="flex flex-wrap gap-2" aria-label="Tools">
        {TOOLS.map((t) => (
          <li key={t.name}>
            <a
              href={`#${t.name}`}
              className="inline-flex h-8 items-center rounded-full bg-surface-2 px-3 font-mono text-meta text-fg-muted hover:text-fg pointer-coarse:h-11"
            >
              {t.name}
            </a>
          </li>
        ))}
      </ul>
      {TOOLS.map((t) => (
        <section key={t.name} id={t.name} className="scroll-mt-24">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 className="font-mono text-xl break-all text-fg">{t.name}</h2>
            <Badge>{t.readOnly ? "read-only" : "writes"}</Badge>
          </div>
          <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-fg-muted">
            {t.description}
          </p>
          {t.params.length ? (
            <dl className="mt-5 divide-y divide-line border-y border-line">
              {t.params.map((p) => (
                <div key={p.name} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[12rem_1fr]">
                  <dt className="min-w-0">
                    <code className="font-mono text-caption break-all text-fg">{p.name}</code>
                    <p className="mt-0.5 font-mono text-meta text-fg-muted">
                      {p.type}
                      {p.required ? ", required" : ""}
                    </p>
                  </dt>
                  <dd className="min-w-0 text-caption leading-relaxed text-fg-muted">
                    {p.description || "No description."}
                    {p.values ? (
                      <span className="mt-1 block font-mono break-words">
                        One of: {p.values.join(", ")}
                      </span>
                    ) : null}
                    {p.default !== undefined ? (
                      <span className="mt-1 block font-mono">
                        Default: {JSON.stringify(p.default)}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 text-caption text-fg-muted">No parameters.</p>
          )}
        </section>
      ))}
    </div>
  );
}
