// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa order summary kit: order #1 of the fictional Halden & Moss store, three
// lines, standard delivery, paid. The page around the card (the top bar, the order's heading card
// and the customer column) stands in for the admin's order page, in Medusa's subtle and base
// colours as plain values (the kit itself brings only the tokens its own classes use).
import { ArrowUturnLeft, PencilSquare } from "@medusajs/icons";
import { OrderSummary } from "@/components/medusa-order-summary";

const LINES = [
  {
    id: "1",
    title: "Basalt Dinner Plate",
    sku: "HM-BASDINPLA-2",
    options: "28 cm",
    unitPrice: "€31.00",
    quantity: 1,
    total: "€31.00",
  },
  {
    id: "2",
    title: "Fennel Serving Bowl",
    sku: "HM-FENSERBOW-2",
    options: "Large",
    unitPrice: "€54.00",
    quantity: 2,
    total: "€108.00",
  },
  {
    id: "3",
    title: "Wren Pillowcase Pair",
    sku: "HM-WREPILPAI-2",
    options: "Oxford",
    unitPrice: "€61.00",
    quantity: 1,
    total: "€61.00",
  },
];

const SECTIONS = [
  [
    { label: "Item Subtotal", value: "€200.00" },
    {
      label: "Shipping Subtotal",
      value: "€6.00",
      breakdown: [{ label: "Standard delivery", value: "€6.00" }],
    },
    { label: "Tax Total", value: "€0.00" },
    { label: "Order Total", value: "€206.00" },
  ],
  [
    { label: "Discount Total", value: "€0.00" },
    { label: "Total After Discount", value: "€206.00" },
  ],
  [
    { label: "Paid Total", value: "€ 206.00 EUR" },
    { label: "Outstanding amount", value: "€ 0.00 EUR" },
  ],
];

const CARD =
  "rounded-lg bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_-1px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04)] dark:bg-[#212124] dark:shadow-[0_-1px_0_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.06),0_0_0_1px_#27272a,0_1px_2px_rgba(0,0,0,0.32),0_2px_4px_rgba(0,0,0,0.32)]";

export default function MedusaOrderSummaryDemo() {
  return (
    <div className="fixed inset-0 flex overflow-auto bg-[#fafafa] font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <aside className="hidden w-[220px] shrink-0 border-[#e4e4e7] border-r p-3 lg:block dark:border-white/10">
        <p className="px-2 py-1.5 font-medium">Halden &amp; Moss</p>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-[52px] items-center border-[#e4e4e7] border-b px-4 text-[#52525b] dark:border-white/10 dark:text-[#a1a1aa]">
          Orders › #1
        </header>
        <main className="flex flex-col gap-3 p-3 lg:flex-row lg:gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className={`${CARD} h-[122px] px-6 py-4 lg:h-[82px]`}>
              <p className="font-medium text-lg">#1</p>
              <p className="text-[#52525b] dark:text-[#a1a1aa]">
                Dec 7, 2026 1:55 AM from Halden &amp; Moss Web
              </p>
            </div>
            <OrderSummary
              lines={LINES}
              sections={SECTIONS}
              actions={[
                { label: "Edit order", icon: <PencilSquare /> },
                "separator",
                { label: "Request return", icon: <ArrowUturnLeft /> },
              ]}
            />
          </div>
          <div className={`${CARD} hidden h-[355px] w-[440px] shrink-0 px-6 py-4 lg:block`}>
            <p className="font-medium text-lg">Customer</p>
          </div>
        </main>
      </div>
    </div>
  );
}
