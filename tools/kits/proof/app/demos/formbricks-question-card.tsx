// Demo for the Formbricks question card kit: the card alone on white, at its measured 846px, 77px
// from the left as in the capture (8px on a phone). Text is not antialiased, as in the original.
// ?bare renders it the same way: the kit needs no wiring.
import { QuestionCard } from "@/components/formbricks-question-card";

export default function FormbricksQuestionCardDemo() {
  return (
    <div
      className="fixed inset-0 overflow-auto bg-white"
      style={{ WebkitFontSmoothing: "auto", MozOsxFontSmoothing: "auto", colorScheme: "light" }}
    >
      <div
        className={`w-full p-2 md:w-[1000px] md:px-[77px] md:pb-24 ${new URLSearchParams(location.search).has("embed") ? "md:pt-[410px]" : "md:pt-24"}`}
      >
        <QuestionCard />
      </div>
    </div>
  );
}
