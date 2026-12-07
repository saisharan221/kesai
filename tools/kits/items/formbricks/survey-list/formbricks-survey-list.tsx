import { Check, CodeXml, EllipsisVertical, Folders, Link2, Pause, Pencil } from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Formbricks (AGPL-3.0); no Formbricks code
//
// Survey list: a table of surveys with status pill, counts, type, dates, author and an options
// button per row. Built from a written spec.
//
//   import { SurveyList } from "@/components/formbricks-survey-list";
//
//   <SurveyList onOpen={(id) => go(id)} onOptions={(id) => menu(id)} />
//
// Following a name, or pressing a row's options button, dispatches a bubbling `kesai:run`
// CustomEvent on `document` ({ value: id } or { value: "options:" + id }). Pass `surveys` for data.
//
// Light only, like the product. The demo data is fictional.
import type * as React from "react";

export type SurveyStatus = "Active" | "Draft" | "Closed" | "Paused";

export interface Survey {
  id: string;
  name: string;
  status: SurveyStatus;
  completed: number;
  type: "App" | "Link";
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

const row = (
  id: string,
  name: string,
  status: SurveyStatus,
  completed: number,
  createdAt: string,
  updatedAt = "11 days ago",
  type: Survey["type"] = "Link",
): Survey => ({
  id,
  name,
  status,
  completed,
  type,
  createdAt,
  updatedAt,
  createdBy: "Ines Varga-Holm",
});

export const DEFAULT_SURVEYS: Survey[] = [
  row("onboarding", "Onboarding check-in", "Active", 30, "Oct 14, 2026", "11 days ago", "App"),
  row("nps", "Quarterly NPS", "Active", 56, "Sep 30, 2026"),
  row("boards", "Shared Boards feedback", "Active", 42, "Oct 28, 2026"),
  row("api-beta", "API beta waitlist", "Draft", 0, "Nov 28, 2026", "9 days ago"),
  row("pricing", "Plus plan pricing poll", "Closed", 22, "Aug 3, 2026"),
  row("cancel", "Cancellation exit survey", "Paused", 14, "Sep 12, 2026"),
];

const COLUMNS: [string, number][] = [
  ["Name", 270],
  ["Status", 145.5],
  ["Completed", 114],
  ["Type", 103.5],
  ["Created at", 155.5],
  ["Updated at", 155.5],
  ["Created by", 162],
];

const STATUS_ICON = { Active: null, Draft: Pencil, Closed: Check, Paused: Pause };

export interface SurveyListProps {
  surveys?: Survey[];
  onOpen?: (id: string) => void;
  onOptions?: (id: string) => void;
  /** State targets for a visual check, state → survey id (focus: that row's options button). */
  targets?: { hover?: string; focus?: string };
  className?: string;
}

// Unlayered CSS, so it outranks Tailwind's layers.
const KIT_CSS = `
.kfsl {
  box-sizing: border-box; width: 100%; overflow-x: auto; background: #fff;
  border: 1px solid #e2e8f0; border-radius: 8px; color-scheme: light;
  font-family: Inter, system-ui, sans-serif; font-size: 14px; line-height: 20px;
  -webkit-font-smoothing: auto; -moz-osx-font-smoothing: auto; color: #0f172a;
}
.kfsl * { box-sizing: border-box; }
.kfsl table {
  width: 100%; min-width: 1166px; margin: 0; table-layout: fixed;
  border-collapse: separate; border-spacing: 0;
}
.kfsl th, .kfsl td {
  height: 55px; padding: 0 0 0 16px; border: 0; border-top: 1px solid #f1f5f9;
  text-align: left; vertical-align: middle; white-space: nowrap; overflow: hidden;
  text-overflow: ellipsis; font-weight: 400;
}
.kfsl th {
  height: 40px; border: 0; font-size: 12px; line-height: 16px; font-weight: 500; color: #45556c;
}
.kfsl tbody tr:first-child td { border-top-color: #e2e8f0; }
.kfsl tbody tr:hover td { background: #f8fafc; }
.kfsl td.kfsl-muted { color: #62748e; }
.kfsl-name, .kfsl-type { display: flex; align-items: center; gap: 12px; }
.kfsl-name { padding-left: 3px; }
.kfsl-name svg { width: 16px; height: 16px; flex: none; color: #62748e; }
.kfsl-name a {
  min-width: 0; overflow: hidden; text-overflow: ellipsis; color: inherit; font-weight: 500;
  text-decoration: none; border-radius: 2px;
}
.kfsl-type { gap: 8px; color: #62748e; }
.kfsl-type svg { width: 16px; height: 16px; flex: none; color: #45556c; }
.kfsl-pill {
  display: inline-flex; align-items: center; gap: 8px; height: 28px; padding: 0 8px 0 4px;
  border-radius: 999px; background: #f1f5f9; color: #314158;
}
.kfsl-pill[data-status="Active"] { background: #ecfdf5; }
.kfsl-pill[data-status="Closed"] { background: #e2e8f0; }
.kfsl-mark {
  display: flex; align-items: center; justify-content: center; width: 20px; height: 20px;
  border-radius: 999px; background: #cbd5e1; color: #45556c;
}
.kfsl-mark svg { width: 12px; height: 12px; }
.kfsl-pill[data-status="Closed"] .kfsl-mark { background: transparent; }
.kfsl-dot { width: 12px; height: 12px; border-radius: 999px; background: #00c950; }
.kfsl td.kfsl-end { padding: 0 7px 0 0; text-align: right; }
.kfsl-more {
  display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px;
  margin: 0; padding: 0; vertical-align: middle; background: #fff; border: 1px solid #e5e7eb;
  border-radius: 8px; color: #314158; cursor: pointer;
}
.kfsl-more svg { width: 16px; height: 16px; }
.kfsl-more:focus-visible, .kfsl-name a:focus-visible { outline: 2px solid #0059b3; outline-offset: -1px; }
.kfsl-name a:focus-visible { outline-offset: 1px; }
.kfsl-sr {
  position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%);
}
`;

export function SurveyList({
  surveys = DEFAULT_SURVEYS,
  onOpen,
  onOptions,
  targets,
  className,
}: SurveyListProps) {
  const run = (value: string) =>
    document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value } }));
  const open = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    run(id);
    onOpen?.(id);
  };

  return (
    <div className={`kfsl${className ? ` ${className}` : ""}`} data-kesai-part="survey-list">
      <style href="kesai-formbricks-survey-list" precedence="medium">
        {KIT_CSS}
      </style>
      <table aria-label="Surveys">
        <colgroup>
          {COLUMNS.map(([name, width]) => (
            <col key={name} style={{ width }} />
          ))}
          <col />
        </colgroup>
        <thead>
          <tr>
            {COLUMNS.map(([name]) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
            <th scope="col">
              <span className="kfsl-sr">Options</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {surveys.map((s) => {
            const Mark = STATUS_ICON[s.status];
            const Type = s.type === "App" ? CodeXml : Link2;
            return (
              <tr
                key={s.id}
                data-kesai-item=""
                data-kesai-target={targets?.hover === s.id ? "hover" : undefined}
              >
                <td>
                  <div className="kfsl-name">
                    <Folders aria-hidden />
                    <a href={`#${s.id}`} onClick={(e) => open(e, s.id)}>
                      {s.name}
                    </a>
                  </div>
                </td>
                <td>
                  <span className="kfsl-pill" data-status={s.status}>
                    {Mark ? (
                      <span className="kfsl-mark">
                        <Mark aria-hidden />
                      </span>
                    ) : (
                      <span className="kfsl-dot" aria-hidden="true" />
                    )}
                    {s.status}
                  </span>
                </td>
                <td>{s.completed}</td>
                <td>
                  <div className="kfsl-type">
                    <Type aria-hidden />
                    {s.type}
                  </div>
                </td>
                <td className="kfsl-muted">{s.createdAt}</td>
                <td className="kfsl-muted">{s.updatedAt}</td>
                <td className="kfsl-muted">{s.createdBy}</td>
                <td className="kfsl-end">
                  <button
                    type="button"
                    className="kfsl-more"
                    aria-label={`Open options for ${s.name}`}
                    data-kesai-target={targets?.focus === s.id ? "focus" : undefined}
                    onClick={() => {
                      run(`options:${s.id}`);
                      onOptions?.(s.id);
                    }}
                  >
                    <EllipsisVertical aria-hidden />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
