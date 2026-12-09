// Demo for the Formbricks survey options kit, written by the clean-room builder (no Formbricks
// code): the end of a survey table, with the button where the capture has it, so the menu opens in
// the same place.
import { SurveyActions } from "@/components/formbricks-survey-actions";

export default function FormbricksSurveyActionsDemo() {
  return (
    <main
      className="fixed inset-0 overflow-hidden bg-[#f8fafc]"
      style={{ WebkitFontSmoothing: "auto", MozOsxFontSmoothing: "auto" }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap"
        precedence="default"
      />
      <h1 className="sr-only">Surveys</h1>
      <div className="absolute top-[200px] right-[24px] left-[248px] h-[372px] rounded-lg border border-[#e2e8f0] bg-white max-md:left-4">
        {[40, 95, 150, 205, 260, 315].map((top) => (
          <div key={top} className="absolute inset-x-0 h-px bg-[#f1f5f9]" style={{ top }} />
        ))}
      </div>
      {/* The author column, which shows at the menu's left edge. */}
      <div aria-hidden="true" className="text-sm text-[#62748e] max-md:hidden">
        {[369, 424, 479, 534].map((top) => (
          <span key={top} className="absolute left-[1209px] whitespace-nowrap" style={{ top }}>
            Ines Varga-Holm
          </span>
        ))}
      </div>
      <div className="absolute top-[307px] right-[32px]">
        <SurveyActions alignOffset={-32} targets={{ hover: "duplicate", focus: "rename" }} />
      </div>
    </main>
  );
}
