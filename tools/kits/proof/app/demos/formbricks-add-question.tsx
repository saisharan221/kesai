// Demo for the Formbricks add question kit, written by the clean-room builder (no Formbricks code):
// the foot of a survey block card, with the button where the capture has it (77px from the left,
// 850px from the top, or the foot of a shorter frame) so the menu opens upward into the same place.
import { AddQuestion } from "@/components/formbricks-add-question";

export default function FormbricksAddQuestionDemo() {
  return (
    <main
      className="fixed inset-0 overflow-hidden bg-[#f8fafc]"
      style={{ WebkitFontSmoothing: "auto", MozOsxFontSmoothing: "auto" }}
    >
      {/* Inter, the font the capture used; the kit falls back to the system sans without it. */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600&display=swap"
        precedence="default"
      />
      <h1 className="sr-only">Survey editor</h1>
      <div className="absolute inset-y-0 right-2 left-2 border-l border-[#cbd5e1] bg-white md:right-auto md:left-[76px] md:w-[640px]" />
      <div className="absolute top-[min(850px,calc(100%-52px))] left-[77px] max-md:left-4">
        <AddQuestion targets={{ hover: "single-select", focus: "file-upload" }} />
      </div>
    </main>
  );
}
