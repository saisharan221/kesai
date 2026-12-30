// The example screen: an ordinary list of invoices, and everything a generator puts on top of it.
// What a habit adds is a `Scrap`, so flight.ts can pull it off, and the room it takes up is a
// `Fold`, which closes behind it. The screen's height never changes: what the habits gave up shows
// as more invoices.
import { Icon, type IconName } from "@cc/ui";
import { type CSSProperties, createContext, type ReactNode, type Ref, useContext } from "react";
import { HABITS, type Habit } from "./habits.ts";
import { INVOICES, type Mark, MONTHS, pounds, STATS, WEEKS } from "./invoices.ts";

const On = createContext<ReadonlySet<Habit>>(new Set());

/** Something only the habit puts there. */
function Scrap({
  of,
  className,
  style,
  children,
}: {
  of: Habit;
  className: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const here = useContext(On).has(of);
  return (
    <span className={className} style={style} data-scrap={of} data-here={here || undefined}>
      {children}
    </span>
  );
}

/** The room for it. `side` closes to the side instead of upwards. */
function Fold({
  of,
  not,
  side,
  children,
}: {
  of: Habit;
  /** Open while the habit is off. */
  not?: boolean;
  side?: boolean;
  children: ReactNode;
}) {
  const on = useContext(On).has(of);
  return (
    <span className="inv-fold" data-side={side} data-open={on !== Boolean(not) || undefined}>
      <span>{children}</span>
    </span>
  );
}

const Frame = () => <Scrap of="frames" className="inv-frame" />;

const Over = ({ children }: { children: string }) => (
  <Fold of="eyebrows">
    <Scrap of="eyebrows" className="inv-eyebrow">
      {children}
    </Scrap>
  </Fold>
);
const Under = ({ children }: { children: string }) => (
  <Fold of="subs">
    <Scrap of="subs" className="inv-sub">
      {children}
    </Scrap>
  </Fold>
);

function Button({ long, short, main }: { long: string; short: string; main?: boolean }) {
  return (
    <span className="inv-button" data-main={main}>
      {main && <Scrap of="glow" className="inv-button-glow" />}
      <Fold of="buttons" side>
        <Scrap of="buttons" className="inv-button-long">
          {long}
        </Scrap>
      </Fold>
      <Fold of="buttons" not side>
        {short}
      </Fold>
    </span>
  );
}

const ICONS: Record<(typeof STATS)[number]["tone"], IconName> = {
  violet: "layers",
  amber: "reload",
  green: "check",
};
function Stat({ label, sum, sub, tone }: (typeof STATS)[number]) {
  return (
    <div className="inv-stat" data-tone={tone}>
      <Frame />
      <Scrap of="stripes" className="inv-stripe" />
      <Fold of="tiles">
        <Scrap of="tiles" className="inv-tile">
          <Icon name={ICONS[tone]} size={18} />
        </Scrap>
      </Fold>
      <p className="inv-label">{label}</p>
      <p className="inv-number">{pounds(sum)}</p>
      <Under>{sub}</Under>
    </div>
  );
}

/** The top of the chart (pounds). */
const MOST = 5000;

export function Invoices({ on, ref }: { on: ReadonlySet<Habit>; ref: Ref<HTMLDivElement> }) {
  const flags = Object.fromEntries(HABITS.map(({ id }) => [`data-${id}`, on.has(id) || undefined]));
  return (
    <On value={on}>
      <div
        ref={ref}
        className="inv"
        aria-hidden="true"
        inert
        // Wrong on purpose, so the design check judges the page around it.
        data-kesai-reproduction="the AI look"
        {...flags}
      >
        <Scrap of="glow" className="inv-blob" style={{ "--n": 0 } as CSSProperties} />
        <Scrap of="glow" className="inv-blob" style={{ "--n": 1 } as CSSProperties} />
        <Scrap of="glow" className="inv-blob" style={{ "--n": 2 } as CSSProperties} />

        <div className="inv-head">
          <div>
            <Over>Billing overview</Over>
            <p className="inv-title">
              Invoices
              <Scrap of="glow" className="inv-title-glow">
                Invoices
              </Scrap>
            </p>
            <Under>Manage and track all of your invoices in one place</Under>
          </div>
          <div className="inv-actions">
            <Button long="Export your invoices" short="Export" />
            <Button long="Create a new invoice" short="New invoice" main />
          </div>
        </div>

        <div className="inv-stats">
          <Frame />
          <div className="inv-pair">
            <Stat {...STATS[0]} />
            <Stat {...STATS[1]} />
          </div>
          <Stat {...STATS[2]} />
        </div>

        <div className="inv-body">
          <div className="inv-list">
            <Frame />
            <Over>Recent activity</Over>
            {INVOICES.map(({ to, mark, id, when, state, sum }) => (
              <div key={id} className="inv-row" data-state={state}>
                <Frame />
                <Scrap of="stripes" className="inv-stripe" />
                <svg viewBox="0 0 24 24" className="inv-mark" aria-hidden="true">
                  {MARKS[mark]}
                </svg>
                <span className="inv-to">
                  {to}
                  <span className="inv-meta">
                    <span className="inv-id">
                      {id}
                      {on.has("dots") ? (
                        <Scrap of="dots" className="inv-sep">
                          •
                        </Scrap>
                      ) : (
                        ", "
                      )}
                      {state !== "Paid" && "due "}
                    </span>
                    {when}
                  </span>
                </span>
                <span className="inv-state">
                  <Scrap of="dots" className="inv-pill" />
                  {state}
                </span>
                <span className="inv-sum">{pounds(sum)}</span>
              </div>
            ))}
          </div>
          <div className="inv-chart">
            <Frame />
            <Over>Insights</Over>
            <p className="inv-chart-title">Paid by week</p>
            <Under>Visualize your payment trends over time</Under>
            <div className="inv-plot">
              {[4000, 2000, 0].map((line) => (
                <span
                  key={line}
                  className="inv-line"
                  data-sum={line ? `${line / 1000}k` : "0"}
                  style={{ bottom: `${(line / MOST) * 100}%` }}
                />
              ))}
              <div className="inv-bars">
                {WEEKS.map((sum, i) => (
                  <span
                    key={i}
                    className="inv-bar"
                    data-december={i >= 8 || undefined}
                    style={{ height: `${(sum / MOST) * 100}%` }}
                  >
                    <Scrap of="glow" className="inv-bar-glow" />
                  </span>
                ))}
              </div>
            </div>
            <div className="inv-months">
              {MONTHS.map(({ name }) => (
                <span key={name}>{name}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </On>
  );
}

/** The customers' own marks. */
const MARKS: Record<Mark, ReactNode> = {
  loaf: (
    <>
      <path
        d="M2.5 11.4C2.5 7.6 6.4 5.5 12 5.5s9.5 2.1 9.5 5.9c0 1.7-.9 2.7-2 3.1v3.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-3.5c-1.1-.4-2-1.4-2-3.1Z"
        fill="#e8a54b"
      />
      <path
        d="m8 8.5-1.5 3.5m5.5-4-1.5 3.5m5.5-3.5-1.5 3.5"
        stroke="#9c5f1c"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </>
  ),
  tiles: (
    <>
      <path d="M12 3v9H3zM12 21v-9h9z" fill="#ff7657" />
      <path d="M21 12h-9V3zM3 12h9v9z" fill="#ffc4ae" />
    </>
  ),
  wheel: (
    <g fill="none" stroke="#2fb5a5" strokeWidth="2.2">
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 3.4v17.2M4.55 7.7l14.9 8.6M19.45 7.7l-14.9 8.6" strokeWidth="1.3" />
      <circle cx="12" cy="12" r="1.5" fill="#2fb5a5" />
    </g>
  ),
  quill: (
    <>
      <path d="M21 3C12.5 3 5.5 7.2 5 17.5 14.5 18 20.5 12 21 3Z" fill="#f17fa6" />
      <path
        d="M3.5 21C6 15.5 10 11 15.5 8"
        stroke="#a8385f"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
    </>
  ),
  rings: (
    <g fill="none" stroke="#f2743d" strokeWidth="2">
      <circle cx="12" cy="8.3" r="5.2" />
      <circle cx="8" cy="15" r="5.2" />
      <circle cx="16" cy="15" r="5.2" />
    </g>
  ),
  moon: <path d="M14.5 2.9A9.3 9.3 0 1 0 21 16.2 8 8 0 0 1 14.5 2.9Z" fill="#f3d564" />,
  sun: (
    <>
      <path d="M4.5 15.5a7.5 7.5 0 0 1 15 0Z" fill="#54b4e6" />
      <path
        d="M3 19.5h18M12 3.5v2M4.2 7l1.5 1.5M19.8 7l-1.5 1.5"
        stroke="#54b4e6"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  flower: (
    <>
      <g fill="#ffb21f">
        <circle cx="12" cy="6.6" r="3.7" />
        <circle cx="17.1" cy="10.3" r="3.7" />
        <circle cx="15.2" cy="16.4" r="3.7" />
        <circle cx="8.8" cy="16.4" r="3.7" />
        <circle cx="6.9" cy="10.3" r="3.7" />
      </g>
      <circle cx="12" cy="12" r="2.7" fill="#8a4a00" />
    </>
  ),
  leaf: (
    <>
      <path d="M11.5 21C4 18.5 2.5 11 5 3.5c6 2.5 9 9 6.5 17.5Z" fill="#57b46a" />
      <path d="M12.5 21c.2-5.5 3-9.5 9-11 .5 6-2.5 10.5-9 11Z" fill="#9ad9a4" />
    </>
  ),
  waves: (
    <path
      d="M2.5 7.5c3.2-3 6.3-3 9.5 0s6.3 3 9.5 0M2.5 12.5c3.2-3 6.3-3 9.5 0s6.3 3 9.5 0M2.5 17.5c3.2-3 6.3-3 9.5 0s6.3 3 9.5 0"
      fill="none"
      stroke="#3fbfc9"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  ),
};
