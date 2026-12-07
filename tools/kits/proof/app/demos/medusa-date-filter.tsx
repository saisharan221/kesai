// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa date filter kit: the orders list of the fictional Halden & Moss store with
// its Created filter added and open on load (?closed: not), as the admin shows it after Add
// filter → Created. Choosing a preset filters the fictional rows below (seven placed today,
// three older). The page around the kit
// uses Medusa's subtle and base colours as plain values (the kit brings only the tokens it uses).
import { useMemo, useState } from "react";
import { DateFilter, type DateFilterValue, DEFAULT_PRESETS } from "@/components/medusa-date-filter";

const DAY = 86_400_000;
const ORDERS = [
  {
    id: 10,
    customer: "Tobiah Okafor",
    ago: 0,
    paid: true,
    status: "Delivered",
    total: "€ 378.00 EUR",
  },
  {
    id: 9,
    customer: "Ines Varga",
    ago: 0,
    paid: false,
    status: "Not fulfilled",
    total: "€ 62.00 EUR",
  },
  {
    id: 8,
    customer: "Hanna Achterberg",
    ago: 0,
    paid: true,
    status: "Shipped",
    total: "€ 68.00 EUR",
  },
  {
    id: 7,
    customer: "Mio Tanaka-Ross",
    ago: 0,
    paid: true,
    status: "Not fulfilled",
    total: "€ 102.00 EUR",
  },
  {
    id: 6,
    customer: "Ruuk Bramley",
    ago: 0,
    paid: false,
    status: "Not fulfilled",
    total: "€ 74.00 EUR",
  },
  { id: 5, customer: "Owen Pike", ago: 0, paid: true, status: "Delivered", total: "€ 121.00 EUR" },
  {
    id: 4,
    customer: "Cass Delacroix",
    ago: 0,
    paid: true,
    status: "Not fulfilled",
    total: "€ 68.00 EUR",
  },
  {
    id: 3,
    customer: "Marit Solberg",
    ago: 20,
    paid: true,
    status: "Fulfilled",
    total: "€ 98.00 EUR",
  },
  {
    id: 2,
    customer: "Tobiah Okafor",
    ago: 75,
    paid: true,
    status: "Shipped",
    total: "€ 42.00 EUR",
  },
  {
    id: 1,
    customer: "Ines Varga",
    ago: 300,
    paid: true,
    status: "Delivered",
    total: "€ 206.00 EUR",
  },
];

const Dot = ({ ok }: { ok: boolean }) => (
  <span
    className={`mr-2 inline-block size-2 rounded-[2px] ${ok ? "bg-[#10b981]" : "bg-[#e11d48]"}`}
  />
);

export default function MedusaDateFilterDemo() {
  const [value, setValue] = useState<DateFilterValue | null>(null);
  const [open, setOpen] = useState(() => !new URLSearchParams(location.search).has("closed"));
  const rows = useMemo(() => {
    if (!value || !("preset" in value)) return ORDERS;
    const days = DEFAULT_PRESETS.find((p) => p.label === value.preset)?.days ?? 0;
    return ORDERS.filter((o) => o.ago <= days);
  }, [value]);
  const today = new Date();
  return (
    <div className="fixed inset-0 flex overflow-auto bg-[#fafafa] font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <aside className="hidden w-[220px] shrink-0 border-[#e4e4e7] border-r p-3 lg:block dark:border-white/10">
        <p className="px-2 py-1.5 font-medium">Halden &amp; Moss</p>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-[52px] items-center border-[#e4e4e7] border-b px-4 text-[#52525b] dark:border-white/10 dark:text-[#a1a1aa]">
          Orders
        </header>
        <main className="p-3">
          <div className="rounded-lg bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_-1px_rgba(0,0,0,0.08)] dark:bg-[#212124] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
            <div className="flex h-[61px] items-center border-[#e4e4e7] border-b px-6 dark:border-white/10">
              <h1 className="font-medium text-lg">Orders</h1>
            </div>
            <div className="flex items-center gap-2 px-6 py-4">
              <DateFilter
                label="Created"
                value={value}
                onChange={setValue}
                onRemove={() => setValue(null)}
                open={open}
                onOpenChange={setOpen}
              />
              <span className="rounded-md px-2 py-1 font-medium shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.12)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]">
                Add filter
              </span>
              <span className="px-2 text-[#52525b] dark:text-[#a1a1aa]">Clear all</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap border-[#e4e4e7] border-t text-left dark:border-white/10">
                <thead className="bg-[#fafafa] text-[#52525b] dark:bg-[#18181a] dark:text-[#a1a1aa]">
                  <tr className="h-12">
                    <th className="w-[150px] px-6 font-medium">Order</th>
                    <th className="w-[149px] font-medium">Date</th>
                    <th className="w-[149px] font-medium">Customer</th>
                    <th className="w-[150px] font-medium">Sales Channel</th>
                    <th className="w-[149px] font-medium">Payment</th>
                    <th className="w-[150px] font-medium">Fulfillment</th>
                    <th className="pr-6 text-right font-medium">Order Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => (
                    <tr
                      key={o.id}
                      className="h-12 border-[#e4e4e7] border-t dark:border-white/10"
                    >
                      <td className="px-6">#{o.id}</td>
                      <td>
                        {new Date(today.getTime() - o.ago * DAY).toLocaleDateString("en-US", {
                          dateStyle: "medium",
                        })}
                      </td>
                      <td>{o.customer}</td>
                      <td>Halden &amp; Moss Web</td>
                      <td>
                        <Dot ok={o.paid} />
                        {o.paid ? "Captured" : "Not paid"}
                      </td>
                      <td>
                        <Dot ok={o.status !== "Not fulfilled"} />
                        {o.status}
                      </td>
                      <td className="pr-6 text-right">{o.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
