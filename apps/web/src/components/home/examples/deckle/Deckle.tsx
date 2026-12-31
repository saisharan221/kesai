// The first example: an orders page for a print shop. Everything on it works on the same choice, an
// order: its prints on the sheet, its line in the list, its packing slip.
import { useState } from "react";
import { DECKLE } from "../example.ts";
import { type AppProps, Room, useBuild, useCheck } from "../Room.tsx";
import { ORDERS, type Order, PRINTED, stateOf, TRIED } from "./data.ts";
import { Orders } from "./Orders.tsx";
import { Sheet } from "./Sheet.tsx";
import { Slip } from "./Slip.tsx";
import { Sold } from "./Sold.tsx";

/** Where its parts will land: the agent has laid the page out before it adds them. */
const PLACES = ["sheet", "orders", "slip", "sold"];

export function Deckle({ take, onAgain }: AppProps) {
  const build = useBuild(take);
  const [at, setAt] = useState(PRINTED);
  const [chosen, setChosen] = useState<string>("2052");
  const [packed, setPacked] = useState<readonly string[]>(["2051"]);
  const order: Order = ORDERS.find((o) => o.id === chosen) ?? ORDERS[1];
  const choose = (id: string) => {
    build.finish();
    setChosen(id);
  };
  const pack = (id: string) => setPacked((p) => [...p, id]);
  useCheck(build, [() => setChosen(TRIED[0]), () => setChosen(TRIED[1]), () => pack(TRIED[1])]);
  return (
    <Room example={DECKLE} build={build} take={take} onAgain={onAgain} className="dk">
      <div className="dk-bar-top">
        <span className="dk-brand">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
            <path
              d="M4 3.5h16v15.2c-1.4 1.6-2.6 1.6-4 0s-2.6-1.6-4 0-2.6 1.6-4 0-2.6-1.6-4 0z"
              fill="var(--dk-ink)"
            />
          </svg>
          Deckle
        </span>
        <span className="dk-nav" aria-hidden="true">
          <span data-on>Today</span>
          <span>Orders</span>
          <span>Prints</span>
          <span>Paper</span>
        </span>
        <span className="dk-now">
          <span>Wed 30 Dec</span>
          <span className="dk-clock">14:12</span>
        </span>
      </div>
      {build.building && PLACES.map((p) => <span key={p} className="dk-place" data-for={p} />)}
      <Sheet
        at={at}
        chosen={chosen}
        running={build.running && !build.building}
        onPrint={setAt}
        onChoose={choose}
      />
      <Orders at={at} chosen={chosen} packed={packed} onChoose={choose} />
      <Slip
        order={order}
        state={stateOf(order, at, packed)}
        onPack={() => {
          build.finish();
          pack(chosen);
        }}
      />
      <Sold />
    </Room>
  );
}
