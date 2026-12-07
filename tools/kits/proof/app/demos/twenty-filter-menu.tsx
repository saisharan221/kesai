// Demo for the Twenty filter-menu kit, written by the clean-room builder (no Twenty code): a
// Companies-like page with twelve fictional rows, and the Filter button in the view bar where the
// product has it (x 1270–1319, y 55.5–79.5 on a 1440×900 page), so the menu opens where the
// product's does. Open on load (?closed: not); ?bare renders <FilterMenu /> with no props;
// ?host uses theme="host".
import {
  IconBrandLinkedin,
  IconBuildingSkyscraper,
  IconCalendar,
  IconChevronDown,
  IconCreativeCommonsSa,
  IconLink,
  IconMap,
  IconPlus,
  IconTable,
  IconUserCircle,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { FilterMenu } from "@/components/twenty-filter-menu";

const COMPANIES: [string, string, string, string][] = [
  ["Lumen Harbor Bank", "lumen-harbor.example", "Lisbon", "bg-stone-100 text-stone-600"],
  ["Aurora Kiln Ceramics", "aurora-kiln.example", "Dublin", "bg-sky-100 text-sky-700"],
  ["Pinecrest Learning", "pinecrest-learning.example", "Oslo", "bg-green-100 text-green-700"],
  ["Saffron Lane Retail", "saffron-lane.example", "Bristol", "bg-pink-100 text-pink-700"],
  ["Ironbark Security", "ironbark-security.example", "Ghent", "bg-neutral-100 text-neutral-600"],
  ["Tidewater Studio", "tidewater-studio.example", "Galway", "bg-cyan-100 text-cyan-700"],
  ["Quartzline Energy", "quartzline.example", "Porto", "bg-blue-100 text-blue-700"],
  ["Marigold Health", "marigold-health.example", "Leeds", "bg-stone-100 text-stone-600"],
  ["Halcyon Freight", "halcyon-freight.example", "Hamburg", "bg-yellow-100 text-yellow-700"],
  ["Copperleaf Foods", "copperleaf.example", "Lyon", "bg-purple-100 text-purple-700"],
  ["Bluefjord Analytics", "bluefjord.example", "Bergen", "bg-slate-100 text-slate-600"],
  [
    "Northwind Robotics",
    "northwind-robotics.example",
    "Rotterdam",
    "bg-fuchsia-100 text-fuchsia-700",
  ],
];

const COLUMNS = [
  { label: "Name", icon: IconBuildingSkyscraper, w: 170.6 },
  { label: "Domain Name", icon: IconLink, w: 104.4 },
  { label: "Created by", icon: IconCreativeCommonsSa, w: 149.8 },
  { label: "Account Owner", icon: IconUserCircle, w: 149.7 },
  { label: "Creation date", icon: IconCalendar, w: 151.2 },
  { label: "Linkedin", icon: IconBrandLinkedin, w: 170 },
  { label: "Address", icon: IconMap, w: 168 },
];

const LINE = "border-[#ebebeb] dark:border-[#222]";

function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia("(max-width: 767.98px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const update = () => setPhone(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return phone;
}

export default function TwentyFilterMenuDemo() {
  const params = new URLSearchParams(location.search);
  const [open, setOpen] = useState(() => !params.has("closed"));
  const [chosen, setChosen] = useState<string | null>(null);
  const theme = params.has("host") ? "host" : "twenty";
  const phone = usePhone();
  // Twenty's phone layout measures every metric at 14/13 of desktop.
  const k = phone ? 14 / 13 : 1;
  const px = (n: number) => `${n * k}px`;

  const menu = params.has("bare") ? (
    <FilterMenu theme={theme} />
  ) : (
    <FilterMenu
      theme={theme}
      open={open}
      onOpenChange={setOpen}
      onSelect={(field, query) => setChosen(query ? `${field.label} (${query})` : field.label)}
    />
  );

  return (
    <div
      className="flex h-dvh w-full overflow-hidden bg-[#f9f9f9] text-[#333] dark:bg-[#181818] dark:text-[#ebebeb]"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", fontSize: px(13) }}
    >
      {!phone && (
        <nav className="flex w-[220px] shrink-0 flex-col gap-1 px-2 py-2">
          <div className="flex h-8 items-center gap-2 px-1 font-medium">
            <span className="flex size-4 items-center justify-center rounded-[4px] bg-red-100 text-[10px] font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
              N
            </span>
            Northstar Demo
          </div>
          <div className="mt-6 px-1 text-[11px] font-medium text-[#999]">Workspace</div>
          {["Companies", "People", "Opportunities", "Tasks", "Notes", "Dashboards"].map((n, i) => (
            <span
              key={n}
              className={`flex h-[30px] items-center rounded-md px-2 ${i === 0 ? "bg-black/5 dark:bg-white/10" : "text-[#666] dark:text-[#b3b3b3]"}`}
            >
              {n}
            </span>
          ))}
        </nav>
      )}
      <main
        className={`relative flex min-w-0 flex-1 flex-col bg-white dark:bg-[#171717] ${phone ? "" : `border-l ${LINE}`}`}
      >
        <header
          className={`flex shrink-0 items-center gap-2 border-b bg-[#fdfdfd] dark:bg-[#1b1b1b] ${LINE}`}
          style={{ height: px(phone ? 47.8 : 46.5), padding: `0 ${px(12)}` }}
        >
          <IconBuildingSkyscraper size={16 * k} stroke={1.6} className="text-indigo-600" />
          <h1 className="font-medium">Companies</h1>
          <span
            className="ml-auto flex items-center rounded-md bg-[#3e63dd] font-medium text-white"
            style={{ height: px(24), padding: `0 ${px(8)}` }}
          >
            + Create
          </span>
        </header>
        <div
          className="flex shrink-0 items-center"
          style={{ height: px(41.5), padding: `0 ${px(phone ? 11 : 9)} 0 ${px(12)}` }}
        >
          <IconTable size={16 * k} stroke={1.6} className="text-[#666] dark:text-[#b3b3b3]" />
          <span className="ml-1.5 font-medium">All Companies</span>
          <span className="ml-1 text-[#b3b3b3]">· 12</span>
          <IconChevronDown size={14 * k} stroke={1.6} className="ml-1 text-[#999]" />
          <div className="ml-auto flex items-center" style={{ gap: px(3) }}>
            {menu}
            <span
              className="flex items-center text-[#666] dark:text-[#b3b3b3]"
              style={{ height: px(24), padding: `0 ${px(8)}` }}
            >
              Sort
            </span>
            <span
              className="flex items-center text-[#666] dark:text-[#b3b3b3]"
              style={{ height: px(24), padding: `0 ${px(8)}` }}
            >
              Options
            </span>
          </div>
        </div>
        <div
          className="min-h-0 flex-1 overflow-hidden"
          style={{ paddingLeft: px(phone ? 18.5 : 13) }}
        >
          <table
            className="border-collapse text-left"
            style={{
              tableLayout: "fixed",
              width: px(
                (phone ? 218.2 - COLUMNS[0].w : 36) + COLUMNS.reduce((t, c) => t + c.w, 0) + 52,
              ),
            }}
          >
            <colgroup>
              {!phone && <col style={{ width: px(36) }} />}
              {COLUMNS.map((c, i) => (
                <col key={c.label} style={{ width: px(phone && i === 0 ? 218.2 : c.w) }} />
              ))}
              <col style={{ width: px(52) }} />
            </colgroup>
            <thead className="text-[#999] dark:text-[#818181]">
              <tr className={`border-y ${LINE}`} style={{ height: px(33) }}>
                {!phone && <th style={{ width: px(36) }} />}
                {COLUMNS.map(({ label, icon: Icon, w }) => (
                  <th
                    key={label}
                    className={`border-r font-normal ${LINE}`}
                    style={{ width: px(w), padding: `0 ${px(8)}` }}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Icon size={16 * k} stroke={1.6} /> {label}
                    </span>
                  </th>
                ))}
                <th style={{ width: px(52), padding: `0 ${px(16)}` }}>
                  <IconPlus size={16 * k} stroke={1.6} />
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPANIES.map(([name, domain, city, tint]) => (
                <tr key={name} className={`border-b ${LINE}`} style={{ height: px(33) }}>
                  {!phone && (
                    <td className="text-center">
                      <span className="inline-block size-3.5 rounded-[3px] border border-[#999] align-middle" />
                    </td>
                  )}
                  <td className={`border-r ${LINE}`} style={{ padding: `0 ${px(6)}` }}>
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] text-[10px] font-semibold ${tint}`}
                      >
                        {name[0]}
                      </span>
                      {name}
                    </span>
                  </td>
                  <td className={`border-r ${LINE}`} style={{ padding: `0 ${px(6)}` }}>
                    <span
                      className="block truncate rounded-full border border-[#ebebeb] dark:border-[#333]"
                      style={{ padding: `0 ${px(8)}` }}
                    >
                      {domain}
                    </span>
                  </td>
                  <td className={`border-r ${LINE}`} style={{ padding: `0 ${px(8)}` }}>
                    <span className="truncate">
                      <span className="text-[9px] font-semibold">API</span> Kesai seed
                    </span>
                  </td>
                  <td className={`border-r ${LINE}`} />
                  <td
                    className={`overflow-hidden whitespace-nowrap text-ellipsis border-r ${LINE}`}
                    style={{ padding: `0 ${px(8)}` }}
                  >
                    about 8 hours ago
                  </td>
                  <td className={`border-r ${LINE}`} />
                  <td className={`border-r ${LINE}`} style={{ padding: `0 ${px(8)}` }}>
                    {city}
                  </td>
                  <td />
                </tr>
              ))}
              <tr className={`border-b text-[#999] ${LINE}`} style={{ height: px(33) }}>
                {!phone && (
                  <td className="text-center">
                    <IconPlus size={16 * k} stroke={1.6} className="inline" />
                  </td>
                )}
                <td colSpan={8} style={{ padding: `0 ${px(8)}` }}>
                  Add New
                </td>
              </tr>
              <tr className={`text-[#999] ${phone ? "hidden" : ""}`} style={{ height: px(33) }}>
                {!phone && <td />}
                <td style={{ padding: `0 ${px(8)}` }}>Calculate</td>
                <td colSpan={4} style={{ padding: `0 ${px(8)}` }}>
                  Count all <span className="text-[#333] dark:text-[#ebebeb]">12</span>
                </td>
                <td style={{ padding: `0 ${px(8)}` }}>
                  Empty of Linkedin <span className="text-[#333] dark:text-[#ebebeb]">100%</span>
                </td>
                <td className="whitespace-nowrap" style={{ padding: `0 ${px(8)}` }}>
                  Not empty of Address <span className="text-[#333] dark:text-[#ebebeb]">12</span>
                </td>
                <td />
              </tr>
            </tbody>
          </table>
          {chosen && (
            <p className="in-data-kesai-embed:hidden px-3 py-2 text-[#999]">Chosen: {chosen}</p>
          )}
        </div>
      </main>
    </div>
  );
}
