// Demo for the Twenty navigation-drawer kit, written by the clean-room builder (no Twenty code):
// the drawer at x 0, y 0, 220×900 on a 1440×900 page and a plain panel beside it from x 220 (its
// left border is the line at the drawer's edge), as in the captures. Companies is the current
// page and both groups are closed. A link prevents the navigation, moves the current page and
// fires kesai:run (the kit does both when onNavigate is given). ?bare renders
// <NavigationDrawer /> with no props; ?host uses theme="host".
import { useState } from "react";
import { NavigationDrawer } from "@/components/twenty-navigation-drawer";

export default function TwentyNavigationDrawerDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "twenty";
  const [current, setCurrent] = useState("companies");
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="fixed inset-0 flex overflow-hidden bg-[#f9f9f9] dark:bg-[#191919]">
      <div className="h-full w-[220px] shrink-0">
        {params.has("bare") ? (
          <NavigationDrawer theme={theme} />
        ) : (
          <NavigationDrawer
            theme={theme}
            current={current}
            onCurrentChange={setCurrent}
            onNavigate={(item) => setLast(item.label)}
            onRun={setLast}
          />
        )}
      </div>
      <main className="relative h-full min-w-0 flex-1 border-l border-[#ebebeb] bg-white text-[13px] text-[#333] dark:border-[#222] dark:bg-[#171717] dark:text-[#ebebeb]">
        {last && (
          <p className="in-data-kesai-embed:hidden absolute right-3 bottom-3 text-[#6e6e6e] dark:text-[#8f8f8f]">
            Last: {last}
          </p>
        )}
      </main>
    </div>
  );
}
