// What to pack next: an order's prints lead, its number and its buyer stay small.
import type { CSSProperties } from "react";
import { contents, ORDERS, type State, stateOf } from "./data.ts";

const SAYS: Record<State, string> = {
  packed: "Packed",
  ready: "Ready to pack",
  printing: "Printing",
  waiting: "Next",
  stuck: "No address",
};

/** The ones after the first, which was packed before you came. Where there is less room, only the
    first five of them show. */
const LISTED = ORDERS.slice(1);

export function Orders({
  at,
  chosen,
  packed,
  onChoose,
}: {
  at: number;
  chosen: string;
  packed: readonly string[];
  onChoose: (order: string) => void;
}) {
  return (
    <section aria-labelledby="dk-orders" className="dk-part dk-orders ex-part" data-lands={2}>
      <h3 id="dk-orders" className="dk-title">
        Orders
      </h3>
      <ul>
        {LISTED.map((order, i) => {
          const { items, title } = contents(order.id);
          const state = stateOf(order, at, packed);
          return (
            <li key={order.id} style={{ "--i": i } as CSSProperties}>
              <button
                type="button"
                className="dk-order"
                aria-pressed={order.id === chosen}
                onClick={() => onChoose(order.id)}
              >
                <img
                  loading="lazy"
                  src={`/media/home/prints/${items[0]?.print}.webp`}
                  alt=""
                  width={36}
                  height={36}
                />
                <span className="dk-order-name">
                  <b>{title}</b>
                  <span>
                    #{order.id} {order.name}
                  </span>
                </span>
                <span className="dk-state" data-state={state}>
                  {SAYS[state]}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
