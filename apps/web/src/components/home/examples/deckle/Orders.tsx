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
      <p id="dk-orders" className="dk-title">
        Orders
      </p>
      <ul>
        {LISTED.map((order, i) => {
          const { items, title } = contents(order.id);
          const state = stateOf(order, at, packed);
          return (
            <li
              key={order.id}
              className="dk-order"
              data-chosen={order.id === chosen || undefined}
              style={{ "--i": i } as CSSProperties}
            >
              <img
                loading="lazy"
                src={`/media/home/prints/${items[0]?.print}.webp`}
                alt=""
                width={36}
                height={36}
              />
              <div className="dk-order-name">
                <button
                  type="button"
                  aria-pressed={order.id === chosen}
                  onClick={() => onChoose(order.id)}
                >
                  {title}
                </button>
                <span>
                  #{order.id} {order.name}
                </span>
              </div>
              <span className="dk-state" data-state={state}>
                {SAYS[state]}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
