// The AI look, one switch per habit. The invoice screen starts as a generator draws it; each switch
// takes one pattern away, and with all of them off it is an ordinary, good screen. Its height never
// changes, so what the patterns gave up shows as more invoices. The patterns are from Kesai's own
// list (/design/tells), which the check looks for on a finished page.
import { button, Icon, type IconName } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { useOnceSeen } from "../useOnceSeen.ts";
import { TELL_COUNT, TELL_SWITCHES, type TellSwitch } from "./tell-switches.ts";

const ALL = TELL_SWITCHES.map((t) => t.id);

const STATS: readonly { label: string; value: string; sub: string; icon: IconName }[] = [
  { label: "Outstanding", value: "£4,120", sub: "Total amount awaiting payment", icon: "layers" },
  { label: "Paid in December", value: "£12,480", sub: "Total received this month", icon: "check" },
  { label: "Overdue", value: "£760", sub: "Requires your attention", icon: "reload" },
];
/** They add up to the three numbers above. */
const INVOICES = [
  { to: "Marlow Bakery", id: "INV-2041", when: "due 4 Jan", state: "Due", sum: "£1,240.00" },
  { to: "Fenwick Cycles", id: "INV-2040", when: "due 22 Dec", state: "Overdue", sum: "£760.00" },
  { to: "Orrin & Daughters", id: "INV-2038", when: "19 Dec", state: "Paid", sum: "£3,150.00" },
  { to: "Tessel Studio", id: "INV-2037", when: "due 2 Jan", state: "Due", sum: "£2,880.00" },
  { to: "Quill & Page", id: "INV-2036", when: "17 Dec", state: "Paid", sum: "£1,620.00" },
  { to: "Nocturne Records", id: "INV-2034", when: "15 Dec", state: "Paid", sum: "£2,310.00" },
  { to: "Lumen Dental", id: "INV-2031", when: "8 Dec", state: "Paid", sum: "£1,990.00" },
  { to: "Saffron Lane", id: "INV-2030", when: "5 Dec", state: "Paid", sum: "£1,150.00" },
  { to: "Alder Physio", id: "INV-2028", when: "3 Dec", state: "Paid", sum: "£980.00" },
  { to: "Harbour Yoga", id: "INV-2027", when: "2 Dec", state: "Paid", sum: "£1,280.00" },
] as const;

function Mock({ on }: { on: ReadonlySet<TellSwitch["id"]> }) {
  const flags = Object.fromEntries(ALL.map((id) => [`data-${id}`, on.has(id) || undefined]));
  return (
    <div
      className="ai-mock"
      aria-hidden="true"
      inert
      // Wrong on purpose, so the design check judges the page around it.
      data-kesai-reproduction="the AI look"
      {...flags}
    >
      <div className="ai-head">
        <div>
          <p className="ai-fold ai-eyebrow">
            <span>Billing overview</span>
          </p>
          <p className="ai-title">
            Invoices
            <span className="ai-title-gradient">Invoices</span>
          </p>
          <p className="ai-fold ai-sub">
            <span>Manage and track all of your invoices in one place</span>
          </p>
        </div>
        <span className="ai-button">
          <span className="ai-button-long">
            <Icon name="copy" size={15} />
            Create a new invoice
          </span>
          <span className="ai-button-short">New invoice</span>
        </span>
      </div>
      <div className="ai-stats">
        {STATS.map((s) => (
          <div key={s.label} className="ai-stat">
            <span className="ai-tile">
              <span>
                <Icon name={s.icon} size={17} />
              </span>
            </span>
            <p className="ai-stat-label">{s.label}</p>
            <p className="ai-stat-value">{s.value}</p>
            <p className="ai-fold ai-sub">
              <span>{s.sub}</span>
            </p>
          </div>
        ))}
      </div>
      <div className="ai-table">
        <p className="ai-fold ai-eyebrow">
          <span>Recent activity</span>
        </p>
        {INVOICES.map((v) => (
          <div key={v.id} className="ai-row">
            <div className="min-w-0">
              <p className="ai-to">{v.to}</p>
              <p className="ai-meta">
                {v.id}
                {on.has("dots") ? " · " : ", "}
                {v.when}
              </p>
            </div>
            <span className="ai-state" data-state={v.state}>
              {v.state}
            </span>
            <span className="ai-sum">{v.sum}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AiLook() {
  const uid = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const timers = useRef<number[]>([]);
  const [on, setOn] = useState<ReadonlySet<TellSwitch["id"]>>(() => new Set(ALL));
  const clean = on.size === 0;

  const stop = () => {
    for (const t of timers.current.splice(0)) window.clearTimeout(t);
  };
  useEffect(() => stop, []);
  const set = (id: TellSwitch["id"], value: boolean) =>
    setOn((was) => {
      const next = new Set(was);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
  /** Flips every switch the same way, one after another. */
  const setAll = (value: boolean, gap: number, wait = 0) => {
    stop();
    timers.current = ALL.map((id, i) => window.setTimeout(() => set(id, value), wait + i * gap));
  };
  // Played once when the section is on screen, unless someone got to a switch first.
  useOnceSeen(wrap, () => {
    if (!touched.current) setAll(false, 420, 900);
  });

  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section">
      <div ref={wrap} className="ai-grid">
        <div className="ai-copy">
          <h2 id={`${uid}-title`} className="page-heading">
            Switch off the AI look
          </h2>
          <p className="page-lede mt-4">
            Kesai checks the finished page for these habits, and your agent fixes what it finds.
          </p>
        </div>
        <Mock on={on} />
        <div className="ai-controls">
          <ul aria-label="Habits on the example screen">
            {TELL_SWITCHES.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on.has(t.id)}
                  className="ai-switch"
                  onClick={() => {
                    touched.current = true;
                    stop();
                    set(t.id, !on.has(t.id));
                  }}
                >
                  {t.label}
                  <span className="ai-track" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={button("primary", "md", "min-w-28")}
              onClick={() => {
                touched.current = true;
                setAll(clean, 70);
              }}
            >
              {clean ? "Bring it back" : "Fix all"}
            </button>
            <Link to="/design/tells" className={button("secondary", "md")}>
              See all {TELL_COUNT}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
