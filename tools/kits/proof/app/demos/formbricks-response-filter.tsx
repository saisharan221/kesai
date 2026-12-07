// Demo for the Formbricks response filter kit, written by the clean-room builder (no Formbricks
// code): a toolbar strip over a few table rows, with the funnel where the capture has it (288px
// from the left, 195px from the top) so the menu opens into the same place.
import { Settings } from "lucide-react";
import { ResponseFilter } from "@/components/formbricks-response-filter";

const ROWS = [
  { top: 243, height: 42 },
  { top: 284, height: 58 },
  { top: 341, height: 58 },
  { top: 398, height: 58 },
];

export default function FormbricksResponseFilterDemo() {
  return (
    <main
      className="fixed inset-0 overflow-hidden bg-[#f8fafc]"
      style={{ WebkitFontSmoothing: "auto", MozOsxFontSmoothing: "auto" }}
    >
      {/* Inter, the font the capture used; the kit falls back to the system sans without it. */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
        precedence="default"
      />
      <h1 className="sr-only">Survey responses</h1>
      {ROWS.map((row) => (
        <div
          key={row.top}
          aria-hidden
          className="absolute right-0 left-0 border-t border-[#e2e8f0] bg-white max-md:hidden"
          style={{ top: row.top, height: row.height }}
        >
          <span className="absolute top-1/2 left-[265px] size-5 -translate-y-1/2 rounded-md border border-[#cbd5e1]" />
          <span className="absolute top-0 bottom-0 left-[510px] border-l border-[#e2e8f0]" />
        </div>
      ))}
      <span
        aria-hidden
        className="absolute top-[416px] left-[325px] text-sm text-[#0f172a] max-md:hidden"
        style={{ fontFamily: "Inter, system-ui, sans-serif" }}
      >
        Nov 30, 2026, 3:00 PM
      </span>
      <Settings
        aria-hidden
        className="absolute top-[206px] left-[256px] size-4 text-[#0f172a] max-md:hidden"
      />
      <div className="absolute top-[195.34px] left-[288px] max-md:top-4 max-md:left-4">
        <ResponseFilter targets={{ hover: "date", focus: "date" }} />
      </div>
    </main>
  );
}
