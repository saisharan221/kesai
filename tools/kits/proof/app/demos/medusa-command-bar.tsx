// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa command bar kit: the fictional Halden & Moss store's Linen collection, its
// products in a table with a checkbox per row. The first row starts selected (?closed: not), as
// after Space on its checkbox; R or the Remove command "removes" the selection (nothing is kept).
// The table uses Medusa's colours as plain values (the kit brings only the bar's tokens).
import { useState } from "react";
import { CommandBar } from "@/components/medusa-command-bar";

const PRODUCTS = [
  ["Harrow Linen Duvet Cover", "3 variants", "Published"],
  ["Marram Storage Basket", "2 variants", "Draft"],
  ["Wren Pillowcase Pair", "2 variants", "Published"],
  ["Moorland Throw", "1 variant", "Published"],
  ["Ashby Tea Towel", "12 variants", "Published"],
];

export default function MedusaCommandBarDemo() {
  const [rows, setRows] = useState(PRODUCTS);
  const [selected, setSelected] = useState<string[]>(() =>
    new URLSearchParams(location.search).has("closed") ? [] : [PRODUCTS[0][0]],
  );
  const [last, setLast] = useState<string | null>(null);
  const toggle = (name: string) =>
    setSelected((s) => (s.includes(name) ? s.filter((n) => n !== name) : [...s, name]));
  const remove = () => {
    setLast(`Removed from Linen: ${selected.join(", ")} (a demo: reload to bring them back)`);
    setRows((r) => r.filter(([n]) => !selected.includes(n)));
    setSelected([]);
  };
  return (
    <div className="fixed inset-0 bg-[#fafafa] p-3 font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <div className="mx-auto min-h-[calc(100vh-24px)] max-w-[900px] overflow-hidden rounded-lg border border-[#e4e4e7] bg-white dark:border-white/10 dark:bg-[#212124]">
        <h1 className="px-6 py-4 text-base font-medium">Products in Linen</h1>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-[#e4e4e7] text-[#52525b] dark:border-white/10 dark:text-[#a1a1aa]">
              <th className="w-12 px-6 py-3">
                <span className="sr-only">Select</span>
              </th>
              <th className="py-3 font-medium">Product</th>
              <th className="py-3 font-medium">Variants</th>
              <th className="py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, variants, status], i) => (
              <tr
                key={name}
                className={`border-b border-[#e4e4e7] last:border-0 dark:border-white/10 ${selected.includes(name) ? "bg-[#eff6ff] dark:bg-[#1e3a8a]/30" : ""}`}
              >
                <td className="px-6 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${name}`}
                    checked={selected.includes(name)}
                    onChange={() => toggle(name)}
                    className="size-4 accent-[#3b82f6]"
                    {...(i === 0
                      ? { "data-kesai-trigger": "", "data-kesai-open-key": "Space" }
                      : {})}
                  />
                </td>
                <td className="py-3">{name}</td>
                <td className="py-3">{variants}</td>
                <td className="py-3">{status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {last && (
        <p className="in-data-kesai-embed:hidden mx-auto mt-3 max-w-[900px] text-[#52525b] dark:text-[#a1a1aa]">
          {last}
        </p>
      )}
      <CommandBar open={selected.length > 0}>
        <CommandBar.Bar>
          <CommandBar.Value>{selected.length} selected</CommandBar.Value>
          <CommandBar.Seperator />
          <CommandBar.Command label="Remove" shortcut="r" action={remove} />
        </CommandBar.Bar>
      </CommandBar>
    </div>
  );
}
