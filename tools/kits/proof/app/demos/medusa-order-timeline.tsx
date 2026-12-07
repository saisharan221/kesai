// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa order timeline kit: the Activity card of the fictional Halden & Moss
// store's order #1, six events placed about an hour ago, the middle three folded. The page around
// it (the top bar, the order's cards and the customer card) stands in for the admin's order page,
// in Medusa's subtle and base colours as plain values (the kit brings only the tokens it uses).
import { useMemo } from "react";
import { OrderTimeline } from "@/components/medusa-order-timeline";

const CARD =
  "rounded-lg bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_-1px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04)] dark:bg-[#212124] dark:shadow-[0_-1px_0_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.06),0_0_0_1px_#27272a,0_1px_2px_rgba(0,0,0,0.32),0_2px_4px_rgba(0,0,0,0.32)]";

export default function MedusaOrderTimelineDemo() {
  const events = useMemo(() => {
    const at = (minutes: number) => new Date(Date.now() - minutes * 60_000);
    return [
      { id: "delivered", title: "Items delivered", time: at(62), detail: "4 items" },
      { id: "shipped", title: "Items shipped", time: at(63), detail: "4 items" },
      { id: "fulfilled", title: "Items fulfilled", time: at(64), detail: "4 items" },
      { id: "captured", title: "Payment captured", time: at(65), detail: "€ 206.00 EUR" },
      { id: "authorized", title: "Payment authorized", time: at(66), detail: "€ 206.00 EUR" },
      { id: "placed", title: "Order placed", time: at(67), detail: "€ 206.00 EUR" },
    ];
  }, []);
  return (
    <div className="fixed inset-0 flex overflow-auto bg-[#fafafa] font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <aside className="hidden w-[220px] shrink-0 border-[#e4e4e7] border-r p-3 lg:block dark:border-white/10">
        <p className="px-2 py-1.5 font-medium">Halden &amp; Moss</p>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-[52px] items-center border-[#e4e4e7] border-b px-4 text-[#52525b] dark:border-white/10 dark:text-[#a1a1aa]">
          Orders › #1
        </header>
        <main className="flex flex-col gap-2 p-3 lg:flex-row">
          <div className="hidden min-w-0 flex-1 flex-col gap-2 lg:flex">
            <div className={`${CARD} h-[83px] px-6 py-4`}>
              <p className="font-medium text-lg">#1</p>
            </div>
            <div className={`${CARD} h-[641px] px-6 py-4`}>
              <p className="font-medium text-lg">Summary</p>
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2 lg:w-[440px]">
            <div className={`${CARD} hidden h-[360px] px-6 py-4 lg:block`}>
              <p className="font-medium text-lg">Customer</p>
            </div>
            <section
              aria-labelledby="activity"
              className={`${CARD} flex flex-col gap-y-8 px-6 py-4`}
            >
              <h2 id="activity" className="font-medium text-lg leading-7">
                Activity
              </h2>
              <OrderTimeline events={events} />
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
