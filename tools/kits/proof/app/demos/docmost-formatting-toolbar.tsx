// Demo for the Docmost formatting toolbar kit: the bar over a line of selected text.
import { FormattingToolbar } from "@/components/docmost-formatting-toolbar";

function DocmostFormattingToolbarDemoPage() {
  return (
    <div
      className="fixed inset-0 overflow-auto bg-white text-[#212529] dark:bg-[#242424] dark:text-[#c9c9c9]"
      style={{
        WebkitFontSmoothing: "antialiased",
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div className="relative mt-10 ml-6 h-[80px] w-[460px]">
        <p className="absolute -top-[19px] left-[94px] text-[20px] leading-7 font-bold">
          Before opening
        </p>
        <div className="absolute top-0 left-0 z-10">
          <FormattingToolbar />
        </div>
        <span
          aria-hidden="true"
          className="absolute top-[38px] left-[73px] text-[18px] leading-[22px] tracking-[-3px] text-[#ced4da] dark:text-[#555]"
        >
          ⠿
        </span>
        <p className="absolute top-[38px] left-[93px] text-[16px] leading-[26px]">
          <span className="mr-[11px] inline-block size-1.5 rounded-full bg-current align-middle" />
          <span className="bg-[#b4d5fe] dark:bg-[#3a4550]">Charge both handheld radios</span>
        </p>
      </div>
    </div>
  );
}

// The Component tab frames this 1440x900 page at the part's place in the captured screen, so on
// desktop the content is moved there.
export default function DocmostFormattingToolbarDemo() {
  return (
    <div className="contents md:[&>*]:left-[350px] md:[&>*]:top-[360.6px]">
      <DocmostFormattingToolbarDemoPage />
    </div>
  );
}
