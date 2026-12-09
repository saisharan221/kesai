// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami pages table kit: the Pages panel where Umami's overview puts it (280px in on
// a wide screen, 562px wide; 12px in on a phone), with the capture's Tidepool Docs numbers.
// Choosing a tab loads its rows after a moment, as Umami's metrics request does; with
// data-kesai-hold on <html> (or ?hold) the rows never arrive, so the loading state stays.
import { useState } from "react";
import { type PagesRow, type PagesTab, PagesTable } from "@/components/umami-pages-table";

const rows = (list: [string, number, number][]): PagesRow[] =>
  list.map(([label, count, percent]) => ({
    label,
    count,
    percent,
    href: `#path=eq.${encodeURIComponent(label)}`,
  }));

const DATA: Record<string, PagesRow[]> = {
  path: rows([
    ["/", 34, 31],
    ["/getting-started", 16, 15],
    ["/reference/cli", 14, 13],
    ["/guides/sync", 13, 12],
    ["/changelog", 12, 11],
    ["/guides/offline", 11, 10],
    ["/reference/config", 8, 7],
  ]),
  url: rows([
    ["/", 34, 31],
    ["/getting-started", 16, 15],
    ["/reference/cli", 14, 13],
    ["/guides/sync", 13, 12],
    ["/changelog", 12, 11],
    ["/guides/offline", 11, 10],
    ["/reference/config", 8, 7],
  ]),
  entry: rows([
    ["/", 33, 47],
    ["/getting-started", 8, 11],
    ["/guides/offline", 7, 10],
    ["/guides/sync", 7, 10],
    ["/reference/config", 5, 7],
    ["/reference/cli", 5, 7],
    ["/changelog", 5, 7],
  ]),
  exit: rows([
    ["/", 21, 30],
    ["/changelog", 10, 14],
    ["/getting-started", 9, 13],
    ["/reference/cli", 9, 13],
    ["/guides/sync", 8, 11],
    ["/guides/offline", 7, 10],
    ["/reference/config", 6, 9],
  ]),
};

const TABS: Omit<PagesTab, "rows" | "isLoading">[] = [
  { id: "path", label: "Path", title: "Path" },
  { id: "url", label: "URL", title: "URL" },
  { id: "entry", label: "Entry page", title: "Path" },
  { id: "exit", label: "Exit page", title: "Path" },
];

export default function UmamiPagesTableDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  const [loaded, setLoaded] = useState<Record<string, boolean>>({ path: true });
  const choose = (id: string) => {
    if (loaded[id]) return;
    const held = () =>
      params.has("hold") || document.documentElement.hasAttribute("data-kesai-hold");
    setTimeout(() => {
      if (!held()) setLoaded((l) => ({ ...l, [id]: true }));
    }, 150);
  };
  const tabs: PagesTab[] = TABS.map((t) => ({
    ...t,
    rows: DATA[t.id],
    isLoading: !loaded[t.id],
  }));
  return (
    <div className="fixed inset-0 overflow-auto bg-[#fafafa] dark:bg-[#262626]">
      <div className="px-3 pt-[207px] pb-8 md:pt-[200px] md:pl-[280px]">
        <PagesTable
          theme={theme}
          tabs={tabs}
          onValueChange={choose}
          moreHref={(tab) => `#view=${tab}`}
          className="md:w-[562px]"
        />
      </div>
    </div>
  );
}
