// Demo for the Docmost space switcher kit, written by the clean-room builder (no Docmost code):
// a 300px sidebar with the current space's button, its popover open, and the page list below it,
// placed where the capture has them.
import { ChevronRight, Ellipsis, EllipsisVertical, Plus } from "lucide-react";
import { SpaceSwitcher } from "@/components/docmost-space-switcher";

const PAGES = [
  { emoji: "⚓", title: "Harbour handbook" },
  { emoji: "🛠️", title: "Maintenance log" },
];

function DocmostSpaceSwitcherDemoPage() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[-apple-system,BlinkMacSystemFont,sans-serif] antialiased dark:bg-[#242424] dark:text-[#c9c9c9]">
      <main className="relative min-h-full w-[300px] max-w-full bg-[#f8f9fa] dark:bg-[#1f1f1f]">
        <h1 className="sr-only">Spaces</h1>
        <div className="absolute top-[50px] left-[5px] z-10 w-[300px]">
          <SpaceSwitcher defaultOpen />
        </div>
        <div className="absolute top-[236px] right-4 left-[18px] flex h-[19px] items-center gap-2.5 text-[12px] text-[#495057] dark:text-[#c9c9c9]">
          <span className="mr-auto">Pages</span>
          {[Ellipsis, Plus].map((Icon, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: two fixed icons
              key={i}
              className="grid size-[18px] place-items-center rounded border border-[#dee2e6] dark:border-[#424242]"
            >
              <Icon aria-hidden className="size-3.5" />
            </span>
          ))}
        </div>
        <ul className="absolute top-[260px] right-2.5 left-[9px] text-[14px] text-[#495057] dark:text-[#c9c9c9]">
          {PAGES.map((page, i) => (
            <li
              key={page.title}
              className={`flex h-[31px] items-center gap-1.5 rounded px-[3px] ${i === 0 ? "bg-[#dee2e6] dark:bg-[#3b3b3b]" : ""}`}
            >
              <ChevronRight aria-hidden className="size-4" />
              <span aria-hidden>{page.emoji}</span>
              <span>{page.title}</span>
              {i === 0 && (
                <span aria-hidden className="ml-auto flex gap-3 pr-0.5">
                  <EllipsisVertical className="size-4" />
                  <Plus aria-hidden className="size-4" />
                </span>
              )}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

// The Component tab frames this 1440x900 page at the part's place in the captured screen, so on
// desktop the content is moved there.
export default function DocmostSpaceSwitcherDemo() {
  return (
    <div className="contents md:[&>*]:top-[-2px]">
      <DocmostSpaceSwitcherDemoPage />
    </div>
  );
}
