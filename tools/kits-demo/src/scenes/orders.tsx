// One order in a shop's admin: Medusa's sidebar, order summary and activity timeline, on a made-up
// shop. The heading and customer cards are plain page.
import {
  ArrowUturnLeft,
  BellAlert,
  BuildingStorefront,
  Buildings,
  CurrencyDollar,
  EllipsisHorizontal,
  OpenRectArrowOut,
  PencilSquare,
  ReceiptPercent,
  ShoppingCart,
  SidebarLeft,
  SquareTwoStack,
  Tag,
  TriangleRightMini,
  User,
  Users,
} from "@medusajs/icons";
import { type ReactNode, useMemo, useState } from "react";
import { OrderSummary } from "@/components/medusa-order-summary";
import { OrderTimeline } from "@/components/medusa-order-timeline";
import { MedusaSidebar } from "@/components/medusa-sidebar";
import { Take } from "./take";

const ITEMS = [
  { icon: <ShoppingCart />, label: "Orders", href: "/orders" },
  {
    icon: <Tag />,
    label: "Products",
    href: "/products",
    items: [
      { label: "Collections", href: "/collections" },
      { label: "Categories", href: "/categories" },
    ],
  },
  { icon: <Buildings />, label: "Inventory", href: "/inventory" },
  { icon: <Users />, label: "Customers", href: "/customers" },
  { icon: <ReceiptPercent />, label: "Promotions", href: "/promotions" },
  { icon: <CurrencyDollar />, label: "Price Lists", href: "/price-lists" },
];

const LINES = [
  {
    id: "1",
    title: "Basalt Dinner Plate",
    sku: "HM-BASDINPLA-2",
    options: "28 cm",
    unitPrice: "€31.00",
    quantity: 4,
    total: "€124.00",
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
    { label: "Item Subtotal", value: "€293.00" },
    {
      label: "Shipping Subtotal",
      value: "€6.00",
      breakdown: [{ label: "Standard delivery", value: "€6.00" }],
    },
    { label: "Tax Total", value: "€0.00" },
    { label: "Order Total", value: "€299.00" },
  ],
  [
    { label: "Paid Total", value: "€ 299.00 EUR" },
    { label: "Outstanding amount", value: "€ 0.00 EUR" },
  ],
];

const CARD =
  "rounded-lg bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_-1px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04)] dark:bg-[#212124] dark:shadow-[0_-1px_0_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.06),0_0_0_1px_#27272a,0_1px_2px_rgba(0,0,0,0.32),0_2px_4px_rgba(0,0,0,0.32)]";
const LINE = "border-[#e4e4e7] dark:border-white/10";
const MUTED = "text-[#52525b] dark:text-[#a1a1aa]";

function Status({ children }: { children: ReactNode }) {
  return (
    <span
      className={`flex h-6 items-center gap-1.5 rounded-md border bg-[#fafafa] px-2 font-medium text-xs dark:bg-white/5 ${LINE} ${MUTED}`}
    >
      <span aria-hidden className="size-2 rounded-[2px] bg-[#10b981]" />
      {children}
    </span>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={`grid grid-cols-[96px_minmax(0,1fr)] gap-3 border-t px-6 py-4 ${LINE}`}>
      <p className={`font-medium ${MUTED}`}>{label}</p>
      <div className={MUTED}>{children}</div>
    </div>
  );
}

export default function OrdersScene() {
  const [path, setPath] = useState("/orders");
  const events = useMemo(() => {
    const at = (minutes: number) => new Date(Date.now() - minutes * 60_000);
    return [
      { id: "shipped", title: "Items shipped", time: at(38), detail: "7 items" },
      { id: "fulfilled", title: "Items fulfilled", time: at(64), detail: "7 items" },
      { id: "captured", title: "Payment captured", time: at(125), detail: "€ 299.00 EUR" },
      { id: "authorized", title: "Payment authorized", time: at(126), detail: "€ 299.00 EUR" },
      { id: "placed", title: "Order placed", time: at(127), detail: "€ 299.00 EUR" },
    ];
  }, []);
  return (
    <div className="medusa-ui flex h-dvh overflow-hidden bg-[#fafafa] font-sans text-[#18181b] text-[13px] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <Take part="medusa/sidebar" className="hidden h-full shrink-0 md:flex">
        <MedusaSidebar
          store="Halden & Moss"
          user="Mara Quillon"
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
            { label: "Log out", icon: <OpenRectArrowOut /> },
          ]}
        />
      </Take>
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`flex h-12 shrink-0 items-center gap-2 border-b px-4 font-medium ${LINE} ${MUTED}`}
        >
          <SidebarLeft aria-hidden />
          <span className="ml-1">Orders</span>
          <TriangleRightMini aria-hidden />
          <span>#1042</span>
          <BellAlert aria-hidden className="ml-auto" />
        </header>
        <main className="grid min-h-0 flex-1 items-start gap-3 overflow-y-auto p-3 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="grid gap-3">
            <div className={`${CARD} flex flex-wrap items-center gap-2 px-6 py-4`}>
              <div className="mr-auto">
                <h1 className="flex items-center gap-1.5 font-medium text-lg leading-7">
                  #1042 <SquareTwoStack aria-hidden className={MUTED} />
                </h1>
                <p className={MUTED}>7 December 2026, online shop</p>
              </div>
              <Status>Captured</Status>
              <Status>Shipped</Status>
              <EllipsisHorizontal aria-hidden className={`ml-2 ${MUTED}`} />
            </div>
            <Take part="medusa/order-summary">
              <OrderSummary
                lines={LINES}
                sections={SECTIONS}
                actions={[
                  { label: "Edit order", icon: <PencilSquare /> },
                  "separator",
                  { label: "Request return", icon: <ArrowUturnLeft /> },
                ]}
              />
            </Take>
          </div>
          <div className="grid gap-3">
            <section className={CARD}>
              <h2 className="px-6 py-4 font-medium text-base">Customer</h2>
              <Row label="Name">Ines Varga</Row>
              <Row label="Contact">
                ines.varga@example.com
                <br />
                +44 7700 900100
              </Row>
              <Row label="Ships to">
                14 Wicker Lane
                <br />
                Harbury HB1 4QT
              </Row>
            </section>
            <Take part="medusa/order-timeline">
              <section
                aria-labelledby="activity"
                className={`${CARD} flex flex-col gap-6 px-6 py-4`}
              >
                <h2 id="activity" className="font-medium text-base">
                  Activity
                </h2>
                <OrderTimeline events={events} />
              </section>
            </Take>
          </div>
        </main>
      </div>
    </div>
  );
}
