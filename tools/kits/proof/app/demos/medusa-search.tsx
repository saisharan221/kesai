// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa search kit: an orders page of the fictional Halden & Moss store, with the
// sidebar's Search button. The search opens on load (?closed: not), as ⌘K shows it. The store's
// records are a small fictional list searched in the page; the destinations and their key
// sequences are the admin's own. The page around the kit uses Medusa's subtle and base colours as
// plain values (the kit itself brings only the tokens its own classes use).
import { useMemo, useRef, useState } from "react";
import {
  MedusaSearch,
  type SearchArea,
  SearchButton,
  type SearchGroup,
  useSearchShortcut,
} from "@/components/medusa-search";

const jump = (label: string, key: string) => ({
  id: label,
  label,
  keys: ["G", key],
  to: `/${label.toLowerCase().replaceAll(" ", "-")}`,
});
const setting = (label: string, ...keys: string[]) => ({
  id: label,
  label,
  keys: ["G", ",", ...keys],
  to: `/settings/${label.toLowerCase().replaceAll(" ", "-")}`,
});

const GROUPS: SearchGroup[] = [
  {
    area: "navigation",
    title: "Jump to",
    items: [
      jump("Campaigns", "K"),
      jump("Categories", "A"),
      jump("Collections", "C"),
      jump("Customer Groups", "G"),
      jump("Customers", "U"),
      jump("Inventory", "I"),
      jump("Orders", "O"),
      jump("Price Lists", "L"),
      jump("Products", "P"),
      jump("Promotions", "M"),
      jump("Reservations", "R"),
    ],
  },
  {
    area: "navigation",
    title: "Settings",
    items: [
      setting("Locations", "L"),
      setting("Product Types", "P"),
      setting("Profile", "M"),
      setting("Publishable API Keys", "J"),
      setting("Regions", "R"),
      setting("Return reasons", "M"),
      setting("Sales Channels", "A"),
      setting("Secret API Keys", "K"),
      setting("Settings"),
      setting("Store", "S"),
      setting("Tax Regions", "T"),
      setting("Users", "U"),
      setting("Workflows", "W"),
    ],
  },
  {
    area: "command",
    title: "Commands",
    items: [{ id: "logout", label: "Logout", keys: ["B", "Y", "E"] }],
  },
];

const AREAS: SearchArea[] = [
  "All areas",
  "Orders",
  "Products",
  "Product Variants",
  "Categories",
  "Inventory",
  "Customers",
  "Customer Groups",
  "Collections",
  "Promotions",
  "Campaigns",
  "Price Lists",
  "Users",
  "Regions",
  "Tax Regions",
  "Return Reasons",
  "Sales Channels",
  "Product Types",
  "Product Tags",
  "Locations",
  "Shipping Profiles",
  "Publishable API Keys",
  "Secret API Keys",
].map((label, i) => ({ value: i === 0 ? "all" : label, label }));
AREAS.push(
  { value: "command", label: "Commands", separatorBefore: true },
  { value: "navigation", label: "Navigation" },
);

/** The store's records: fictional, searched by title, subtitle and tags (a variant's product). */
const RECORDS: { area: string; title: string; subtitle?: string; tags?: string }[] = [
  { area: "Products", title: "Ashby Tea Towel" },
  { area: "Products", title: "Rowan Napkins" },
  { area: "Products", title: "Fenwick Throw" },
  {
    area: "Product Variants",
    title: "Moss / Set of 4",
    subtitle: "HM-ASHTEATOW-MOS-3",
    tags: "Ashby Tea Towel",
  },
  {
    area: "Product Variants",
    title: "Oat / Pair",
    subtitle: "HM-ASHTEATOW-OAT-2",
    tags: "Ashby Tea Towel",
  },
  {
    area: "Product Variants",
    title: "Rust / Single",
    subtitle: "HM-ASHTEATOW-RUS-1",
    tags: "Ashby Tea Towel",
  },
  { area: "Shipping Profiles", title: "Default Shipping Profile", tags: "ashby rowan fenwick" },
  { area: "Customers", title: "Ines Varga", subtitle: "ines.varga@example.com" },
  { area: "Collections", title: "Linen" },
];

function search(q: string, area: string): SearchGroup[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const groups = new Map<string, SearchGroup>();
  for (const r of RECORDS) {
    if (area !== "all" && r.area !== area) continue;
    const hay = `${r.title} ${r.subtitle ?? ""} ${r.tags ?? ""}`.toLowerCase();
    if (!hay.includes(needle)) continue;
    const g = groups.get(r.area) ?? { area: r.area, title: r.area, items: [] };
    g.items.push({ id: r.title, label: r.title, subtitle: r.subtitle });
    groups.set(r.area, g);
  }
  return [...groups.values()];
}

const NAV = ["Orders", "Products", "Inventory", "Customers", "Promotions", "Price Lists"];

export default function MedusaSearchDemo() {
  const [open, setOpen] = useState(() => !new URLSearchParams(location.search).has("closed"));
  const [query, setQuery] = useState({ q: "", area: "all" });
  const [last, setLast] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  useSearchShortcut(setOpen);
  const results = useMemo(() => search(query.q, query.area), [query]);
  return (
    <div className="fixed inset-0 flex flex-col bg-[#fafafa] sm:flex-row font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <aside className="flex shrink-0 flex-col gap-y-1 border-[#e4e4e7] border-b p-3 sm:w-[220px] sm:border-r sm:border-b-0 dark:border-white/10">
        <p className="px-2 py-1.5 font-medium">Halden &amp; Moss</p>
        <SearchButton ref={button} onClick={() => setOpen(true)} />
        {NAV.map((n) => (
          <a
            key={n}
            href={`#${n}`}
            className={`hidden rounded-md px-2 sm:block py-1 font-medium ${n === "Orders" ? "bg-white shadow-sm dark:bg-white/10" : "text-[#52525b] dark:text-[#a1a1aa]"}`}
          >
            {n}
          </a>
        ))}
      </aside>
      <main className="flex-1 p-3">
        <div className="rounded-lg border border-[#e4e4e7] bg-white px-6 py-4 dark:border-white/10 dark:bg-[#212124]">
          <h1 className="text-lg font-medium">Orders</h1>
          {last && (
            <p className="in-data-kesai-embed:hidden mt-1 text-[#52525b] dark:text-[#a1a1aa]">
              {last}
            </p>
          )}
        </div>
      </main>
      <MedusaSearch
        open={open}
        onOpenChange={setOpen}
        groups={GROUPS}
        areas={AREAS}
        staticAreas={{ navigation: ["navigation"], command: ["command"] }}
        results={results}
        onQueryChange={(q, area) => setQuery({ q, area })}
        onSelect={(item) => setLast(`Opened ${item.label} (a demo: nothing navigates)`)}
      />
    </div>
  );
}
