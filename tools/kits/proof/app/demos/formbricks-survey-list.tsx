// Demo for the Formbricks survey list kit, written by the clean-room builder (no Formbricks code):
// the table card at the captured 1168px on the page colour.
import { SurveyList } from "@/components/formbricks-survey-list";

export default function FormbricksSurveyListDemo() {
  return (
    <main
      className="min-h-screen bg-[#f8fafc] p-6"
      style={{ WebkitFontSmoothing: "auto", MozOsxFontSmoothing: "auto" }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap"
        precedence="default"
      />
      <h1 className="sr-only">Surveys</h1>
      <div
        className={`mx-auto max-w-[1168px] ${new URLSearchParams(location.search).has("embed") ? "md:absolute md:top-[201px] md:left-[248px] md:w-[1168px]" : ""}`}
      >
        <SurveyList targets={{ hover: "nps", focus: "nps" }} />
      </div>
    </main>
  );
}
