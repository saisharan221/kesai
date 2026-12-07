// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa sidebar kit: the fictional Halden & Moss store's admin on its Products
// page, so Products is current and its pages (Collections, Categories, Options) open beneath it.
// Links go nowhere (#). The page beside the sidebar uses Medusa's subtle and base colours as plain
// values (the kit itself brings only the tokens its own classes use).
import {
  BookOpen,
  BuildingStorefront,
  Buildings,
  CurrencyDollar,
  Keyboard,
  OpenRectArrowOut,
  ReceiptPercent,
  ShoppingCart,
  Tag,
  User,
  Users,
} from "@medusajs/icons";
import { useState } from "react";
import { MedusaSidebar } from "@/components/medusa-sidebar";

const ITEMS = [
  { icon: <ShoppingCart />, label: "Orders", href: "/orders" },
  {
    icon: <Tag />,
    label: "Products",
    href: "/products",
    items: [
      { label: "Collections", href: "/collections" },
      { label: "Categories", href: "/categories" },
      { label: "Options", href: "/product-options" },
    ],
  },
  {
    icon: <Buildings />,
    label: "Inventory",
    href: "/inventory",
    items: [{ label: "Reservations", href: "/reservations" }],
  },
  {
    icon: <Users />,
    label: "Customers",
    href: "/customers",
    items: [{ label: "Customer Groups", href: "/customer-groups" }],
  },
  {
    icon: <ReceiptPercent />,
    label: "Promotions",
    href: "/promotions",
    items: [{ label: "Campaigns", href: "/campaigns" }],
  },
  { icon: <CurrencyDollar />, label: "Price Lists", href: "/price-lists" },
];

export default function MedusaSidebarDemo() {
  const [path, setPath] = useState("/products");
  return (
    <div className="fixed inset-0 flex bg-[#fafafa] font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <MedusaSidebar
        store="Halden & Moss"
        user="admin@kesai.example"
        items={ITEMS}
        currentPath={path}
        renderLink={({ href, ...props }) => (
          <a
            {...props}
            href={`#${href}`}
            onClick={(e) => {
              e.preventDefault();
              setPath(href);
            }}
          />
        )}
        storeMenu={[
          { label: "Store settings", icon: <BuildingStorefront />, href: "/settings/store" },
          "separator",
          { label: "Log out", icon: <OpenRectArrowOut /> },
        ]}
        userMenu={[
          { label: "Profile settings", icon: <User />, href: "/settings/profile" },
          "separator",
          { label: "Documentation", icon: <BookOpen />, href: "/docs" },
          "separator",
          { label: "Shortcuts", icon: <Keyboard /> },
          "separator",
          { label: "Log out", icon: <OpenRectArrowOut /> },
        ]}
      />
      <main className="flex-1 p-2">
        <div className="rounded-lg border border-[#e4e4e7] bg-white px-6 py-4 dark:border-white/10 dark:bg-[#212124]">
          <h1 className="text-lg font-medium">
            {ITEMS.flatMap((i) => [i, ...(i.items ?? [])]).find((i) => i.href === path)?.label ??
              "Settings"}
          </h1>
        </div>
      </main>
    </div>
  );
}
