// The packing slip of the chosen order, on paper: its prints, who they go to, and the label at the
// foot, which is printed once the order is packed.
import { Icon } from "@cc/ui";
import { box, contents, euros, type Order, type State } from "./data.ts";

/** The bars of its label, from its number: the same for the same order. */
const bars = (id: string) =>
  Array.from({ length: 46 }, (_, i) => 1 + ((Number(id) * (i + 3) * 7) % 11) / 5);

export function Slip({ order, state, onPack }: { order: Order; state: State; onPack: () => void }) {
  const { items, title, price } = contents(order.id);
  // Two prints lie on top of each other, the larger one below.
  const pile = items.slice(0, 2);
  const packed = state === "packed";
  return (
    <section aria-label="Packing slip" className="dk-part dk-slip ex-part" data-lands={2}>
      <div className="dk-art" key={order.id} data-pile={pile.length}>
        {pile.map((p) => (
          <img key={p.x} loading="lazy" src={`/media/home/prints/${p.print}.webp`} alt="" />
        ))}
      </div>
      <div className="dk-about">
        <h3 className="dk-slip-title">{title}</h3>
        <p>{[...new Set(items.map((p) => p.size))].join(" and ")} cm</p>
        <dl>
          <div>
            <dt>To</dt>
            <dd>
              {order.name}
              <span>{order.address ? order.address.join(", ") : "Ask for the address"}</span>
            </dd>
          </div>
          <div>
            <dt>Box</dt>
            <dd>{box(order.id)}</dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>{euros(price)}</dd>
          </div>
        </dl>
      </div>
      <div className="dk-foot" data-packed={packed || undefined}>
        <span className="dk-label" aria-hidden="true">
          {bars(order.id).map((w, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the bars of one label never move.
            <i key={i} style={{ width: `${w}px` }} />
          ))}
        </span>
        <button
          type="button"
          className="dk-pack"
          disabled={packed || state === "stuck"}
          onClick={onPack}
        >
          {packed && <Icon name="check" size={16} />}
          {packed ? "Packed" : "Print label"}
        </button>
      </div>
    </section>
  );
}
