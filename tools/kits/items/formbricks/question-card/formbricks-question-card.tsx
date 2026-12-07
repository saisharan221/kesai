import "@fontsource-variable/inter";
// SPDX-License-Identifier: MIT
// Behaviour modelled on Formbricks (AGPL-3.0); no Formbricks code
//
// Survey question card: a header that folds the card, with move, duplicate, delete and more
// actions, over Content and Settings tabs (WAI-ARIA tabs: the arrow keys move and select, wrapping).
// Content holds the question text, a Required switch, the rating scale and range, and the two end
// labels; Settings holds the display condition and the question code. Built from a written spec.
//
// Usage: works with no props.
//
//   import { QuestionCard } from "@/components/formbricks-question-card";
//
//   <QuestionCard />
//   <QuestionCard defaultQuestion="How was it?" code="q2" onAction={(value) => …} />
//
// Header actions call onAction and dispatch `kesai:run` on document with { value }. The product has
// no dark mode, so the card is light only. Styling ships as a scoped <style> keyed on `.kfq`.
import {
  ArrowDown,
  ArrowUp,
  AtSign,
  Bold,
  ChevronDown,
  Copy,
  Ellipsis,
  ImagePlus,
  Italic,
  Link,
  List,
  ListOrdered,
  Pencil,
  Plus,
  Star,
  Trash2,
  Underline,
} from "lucide-react";
import * as React from "react";

export type QuestionCardAction =
  | "move-up"
  | "move-down"
  | "duplicate"
  | "delete"
  | "more"
  | "add-image"
  | "add-description"
  | "reset-codes";

export interface QuestionCardProps {
  defaultQuestion?: string;
  /** The question's code, shown in the header and in Settings. */
  code?: string;
  defaultRequired?: boolean;
  defaultLowerLabel?: string;
  defaultUpperLabel?: string;
  /** Whether the question can move up or down in its survey. */
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  defaultTab?: "content" | "settings";
  onAction?: (action: QuestionCardAction) => void;
  className?: string;
}

const TABS = [
  { id: "content", label: "Content" },
  { id: "settings", label: "Settings" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const CSS = `
.kfq { box-sizing: border-box; width: 846px; max-width: 100%; border: 1px solid #90a1b9; border-radius: 8px; background: #fff; color: #1d293d; font: 400 14px/20px "Inter Variable", Inter, system-ui, sans-serif; text-align: left; }
.kfq *, .kfq *::before, .kfq *::after { box-sizing: border-box; }
.kfq [hidden] { display: none !important; }
.kfq button, .kfq input, .kfq textarea, .kfq select { font: inherit; color: inherit; margin: 0; letter-spacing: normal; }
.kfq button { border: 0; background: none; padding: 0; cursor: pointer; }
.kfq button:disabled { cursor: default; }
.kfq :is(button, input, textarea, select):focus-visible { outline: 2px solid #0f172a; outline-offset: 1px; }
.kfq svg { flex: none; }
.kfq p { margin: 0; }
.kfq-head { display: flex; height: 72px; padding: 0 16px 0 0; align-items: center; background: #f8fafc; border-radius: 7px 7px 0 0; cursor: pointer; }
.kfq-fold { display: flex; flex: 1; min-width: 0; height: 100%; align-items: center; gap: 12px; padding: 0 16px !important; text-align: left; }
.kfq .kfq-fold:focus-visible { outline-offset: -3px; }
.kfq-heading { display: grid; gap: 4px; min-width: 0; }
.kfq-title { font-weight: 600; color: #000; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kfq-meta { font-size: 12px; line-height: 16px; color: #62748e; }
.kfq-actions { display: flex; margin-top: -2px; }
.kfq-actions button { display: grid; place-items: center; width: 36px; height: 40px; border-radius: 6px; color: #000; }
.kfq-actions button:last-child { width: 40px; }
.kfq-actions button:disabled { color: #8b929d; }
.kfq-actions button:not(:disabled):hover { background: #e2e8f0; }
.kfq-tabs { display: flex; gap: 12px; margin: 8px 16px 0; height: 36px; border-bottom: 1px solid #e2e8f0; }
.kfq .kfq-tab { height: 35px; padding: 0 12px 1px; font-weight: 500; color: #62748e; border-bottom: 2px solid transparent; margin-bottom: 0; }
.kfq .kfq-tab[aria-selected="true"] { color: #0f172b; border-bottom-color: #14b8a6; }
.kfq .kfq-tab:focus-visible { outline: none; box-shadow: -2px 0 0 #0f172a, 2px 0 0 #0f172a; }
.kfq-panel { padding: 0 16px 16px; }
.kfq-label { display: block; font-weight: 500; }
.kfq-row { display: flex; justify-content: space-between; align-items: center; margin-top: 27px; }
.kfq-required { display: flex; align-items: center; gap: 8px; font-weight: 500; }
.kfq .kfq-switch { width: 40px; height: 20px; padding: 2px; border-radius: 10px; background: #cbd5e1; }
.kfq .kfq-switch span { display: block; width: 16px; height: 16px; border-radius: 8px; background: #fff; }
.kfq .kfq-switch[aria-checked="true"] { background: #0f172a; }
.kfq .kfq-switch[aria-checked="true"] span { transform: translateX(20px); }
.kfq-editor { display: flex; gap: 8px; align-items: flex-start; margin-top: 9px; }
.kfq-rich { flex: 1; min-width: 0; height: 92px; border: 1px solid #cbd5e1; border-radius: 8px; position: relative; }
.kfq-tools { display: flex; gap: 8px; padding: 5px 5px 0; overflow: hidden; }
.kfq-tools button { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 6px; color: #314158; flex: none; }
.kfq-tools button:disabled { color: #a7b1bf; }
.kfq-tools button[aria-pressed="true"], .kfq-tools button:not(:disabled):hover { background: #f1f5f9; }
.kfq .kfq-text { display: block; width: 100%; height: 53px; border: 0; background: none; resize: none; padding: 11px 11px 0; color: #000; border-radius: 0 0 8px 8px; }
.kfq-grip { position: absolute; right: 3px; bottom: 3px; width: 7px; height: 7px; background: linear-gradient(135deg, transparent 42%, #475569 43% 54%, transparent 55% 71%, #475569 72% 83%, transparent 84%); }
.kfq .kfq-image { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 6px; background: #f1f5f9; border: 1px solid #e2e8f0; flex: none; }
.kfq .kfq-soft { display: inline-flex; align-items: center; gap: 20px; height: 31px; padding: 0 13px; border: 1px solid #e2e8f0; border-radius: 6px; background: #f1f5f9; font-size: 12px; font-weight: 500; }
.kfq .kfq-soft:disabled { color: #8d96a5; background: #f8fafc; border-color: #f1f5f9; }
.kfq .kfq-describe { display: flex; margin-top: 19px; }
.kfq-cols { display: grid; grid-template-columns: 1fr 1fr; column-gap: 32px; }
.kfq-scale { margin-top: 16px; }
.kfq-ends { margin-top: 15px; }
.kfq-select { position: relative; margin-top: 9px; }
.kfq-select select { appearance: none; width: 100%; height: 40px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; padding: 0 48px 0 12px; }
.kfq-select[data-icon] select { padding-left: 44px; }
.kfq-select > svg { position: absolute; pointer-events: none; }
.kfq-select::after { content: ""; position: absolute; right: 40px; top: 9px; height: 22px; width: 1px; background: #e2e8f0; }
.kfq .kfq-input { display: block; width: 100%; height: 40px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; padding: 0 12px; margin-top: 5px; }
.kfq-muted { color: #62748e; }
.kfq-condition { padding-top: 13px; }
.kfq-condition > p { margin: 1px 0 12px; }
.kfq hr { border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0 0; }
.kfq-recode { display: flex; justify-content: space-between; gap: 16px; margin-top: 15px; }
.kfq-recode p { margin-top: 4px; }
.kfq .kfq-reset { height: 31px; margin-top: 7px; padding: 0 12px; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 12px; font-weight: 500; flex: none; }
.kfq-code { margin-top: 15px; }
.kfq .kfq-code .kfq-input { width: 300px; max-width: 100%; height: 36px; }
@media (max-width: 640px) {
  .kfq-head { height: auto; flex-wrap: wrap; justify-content: flex-end; padding-bottom: 4px; }
  .kfq-fold { flex-basis: 100%; height: 64px; }
  .kfq-title { white-space: normal; }
  .kfq-cols { grid-template-columns: 1fr; row-gap: 12px; }
}
`;

export function QuestionCard({
  defaultQuestion = "How would you rate the new Shared Boards?",
  code = "q1",
  defaultRequired = true,
  defaultLowerLabel = "Not useful",
  defaultUpperLabel = "Very useful",
  canMoveUp = false,
  canMoveDown = true,
  defaultTab = "content",
  onAction,
  className,
}: QuestionCardProps) {
  const id = React.useId();
  const [open, setOpen] = React.useState(true);
  const [tab, setTab] = React.useState<Tab>(defaultTab);
  const [question, setQuestion] = React.useState(defaultQuestion);
  const [required, setRequired] = React.useState(defaultRequired);
  const [marks, setMarks] = React.useState<string[]>([]);
  const [questionCode, setQuestionCode] = React.useState(code);
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const run = (value: QuestionCardAction) => {
    onAction?.(value);
    document.dispatchEvent(new CustomEvent("kesai:run", { detail: { value } }));
  };

  const onTabKey = (event: React.KeyboardEvent, index: number) => {
    const to = {
      ArrowRight: (index + 1) % TABS.length,
      ArrowLeft: (index - 1 + TABS.length) % TABS.length,
      Home: 0,
      End: TABS.length - 1,
    }[event.key];
    const next = to === undefined ? undefined : TABS[to];
    if (to === undefined || !next) return;
    event.preventDefault();
    setTab(next.id);
    tabRefs.current[to]?.focus();
  };

  const mark = (name: string, label: string, Icon: typeof Bold) => (
    <button
      type="button"
      aria-label={label}
      aria-pressed={marks.includes(name)}
      onClick={() =>
        setMarks((m) => (m.includes(name) ? m.filter((x) => x !== name) : [...m, name]))
      }
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );

  const actions = [
    { value: "move-up", label: "Move up", Icon: ArrowUp, disabled: !canMoveUp },
    { value: "move-down", label: "Move down", Icon: ArrowDown, disabled: !canMoveDown },
    { value: "duplicate", label: "Duplicate question", Icon: Copy, disabled: false },
    { value: "delete", label: "Delete question", Icon: Trash2, disabled: false },
    { value: "more", label: "More actions", Icon: Ellipsis, disabled: false },
  ] as const;

  return (
    <section
      className={className ? `kfq ${className}` : "kfq"}
      data-kesai-part="question-card"
      aria-label={`Question ${code}`}
    >
      <style>{CSS}</style>
      <div className="kfq-head">
        <button
          type="button"
          className="kfq-fold"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={() => setOpen((o) => !o)}
        >
          <Star size={18} strokeWidth={1.75} color="#314158" aria-hidden="true" />
          <span className="kfq-heading">
            <span className="kfq-title" data-kesai-target="hover">
              {question}
            </span>
            <span className="kfq-meta">
              {required ? "Required" : "Optional"} · {questionCode}
            </span>
          </span>
        </button>
        <div className="kfq-actions">
          {actions.map(({ value, label, Icon, disabled }) => (
            <button
              key={value}
              type="button"
              aria-label={label}
              disabled={disabled}
              onClick={() => run(value)}
            >
              <Icon size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <div id={`${id}-body`} hidden={!open}>
        <div className="kfq-tabs" role="tablist" aria-label="Question sections">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${t.id}`}
              className="kfq-tab"
              aria-selected={tab === t.id}
              aria-controls={`${id}-panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              data-kesai-item=""
              data-kesai-target={t.id === "settings" ? "selected focus" : undefined}
              onClick={() => setTab(t.id)}
              onFocus={() => setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div
          className="kfq-panel"
          role="tabpanel"
          id={`${id}-panel-content`}
          aria-labelledby={`${id}-tab-content`}
          hidden={tab !== "content"}
        >
          <div className="kfq-row">
            <label className="kfq-label" htmlFor={`${id}-question`}>
              Question*
            </label>
            <span className="kfq-required">
              <span aria-hidden="true">Required</span>
              <button
                type="button"
                role="switch"
                className="kfq-switch"
                aria-label="Required"
                aria-checked={required}
                onClick={() => setRequired((r) => !r)}
              >
                <span />
              </button>
            </span>
          </div>
          <div className="kfq-editor">
            <div className="kfq-rich">
              <div className="kfq-tools">
                {mark("bold", "Bold", Bold)}
                {mark("italic", "Italic", Italic)}
                {mark("underline", "Underline", Underline)}
                {mark("bullets", "Bulleted list", List)}
                {mark("numbers", "Numbered list", ListOrdered)}
                <button type="button" aria-label="Link" disabled>
                  <Link size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Mention"
                  onClick={() => setQuestion((q) => `${q}@`)}
                >
                  <AtSign size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Edit link" disabled>
                  <Pencil size={16} aria-hidden="true" />
                </button>
              </div>
              <textarea
                id={`${id}-question`}
                className="kfq-text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                style={{
                  fontWeight: marks.includes("bold") ? 700 : undefined,
                  fontStyle: marks.includes("italic") ? "italic" : undefined,
                  textDecoration: marks.includes("underline") ? "underline" : undefined,
                }}
              />
              <span className="kfq-grip" aria-hidden="true" />
            </div>
            <button
              type="button"
              className="kfq-image"
              aria-label="Add image"
              onClick={() => run("add-image")}
            >
              <ImagePlus size={16} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            className="kfq-soft kfq-describe"
            onClick={() => run("add-description")}
          >
            <Plus size={14} aria-hidden="true" />
            Add description
          </button>
          <div className="kfq-cols kfq-scale">
            <div>
              <label className="kfq-label" htmlFor={`${id}-scale`}>
                Scale
              </label>
              <div className="kfq-select" data-icon="">
                <select id={`${id}-scale`} defaultValue="star">
                  <option value="star">Star</option>
                  <option value="number">Number</option>
                  <option value="smiley">Smiley</option>
                </select>
                <Star size={18} style={{ left: 14, top: 10 }} aria-hidden="true" />
                <ChevronDown size={16} color="#62748e" style={{ right: 12, top: 12 }} />
              </div>
            </div>
            <div>
              <label className="kfq-label" htmlFor={`${id}-range`}>
                Range
              </label>
              <div className="kfq-select">
                <select id={`${id}-range`} defaultValue="5">
                  <option value="5">5 points (recommended)</option>
                  <option value="3">3 points</option>
                  <option value="7">7 points</option>
                  <option value="10">10 points</option>
                </select>
                <ChevronDown size={16} color="#62748e" style={{ right: 12, top: 12 }} />
              </div>
            </div>
          </div>
          <div className="kfq-cols kfq-ends">
            <div>
              <label className="kfq-label" htmlFor={`${id}-lower`}>
                Lower Label
              </label>
              <input id={`${id}-lower`} className="kfq-input" defaultValue={defaultLowerLabel} />
            </div>
            <div>
              <label className="kfq-label" htmlFor={`${id}-upper`}>
                Upper Label
              </label>
              <input id={`${id}-upper`} className="kfq-input" defaultValue={defaultUpperLabel} />
            </div>
          </div>
        </div>

        <div
          className="kfq-panel"
          role="tabpanel"
          id={`${id}-panel-settings`}
          aria-labelledby={`${id}-tab-settings`}
          hidden={tab !== "settings"}
        >
          <div className="kfq-condition">
            <span className="kfq-label">Show question if...</span>
            <p className="kfq-muted">
              Shown and hidden live as the answers above it change. Conditions can use earlier
              blocks and the questions above it on this page.
            </p>
            <button type="button" className="kfq-soft" disabled>
              <Plus size={14} aria-hidden="true" />
              Add condition
            </button>
          </div>
          <hr />
          <div className="kfq-recode">
            <div>
              <span className="kfq-label">Recode</span>
              <p className="kfq-muted">
                You will not be able to change it when the survey is active
              </p>
            </div>
            <button
              type="button"
              className="kfq-reset"
              onClick={() => {
                setQuestionCode(code);
                run("reset-codes");
              }}
            >
              Reset all
            </button>
          </div>
          <div className="kfq-code">
            <label className="kfq-label" htmlFor={`${id}-code`}>
              Question code
            </label>
            <input
              id={`${id}-code`}
              className="kfq-input"
              value={questionCode}
              onChange={(e) => setQuestionCode(e.target.value)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
