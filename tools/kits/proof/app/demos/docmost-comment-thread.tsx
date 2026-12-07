// Demo for the Docmost comment thread kit: the card alone on the side panel's background.
import { CommentThread } from "@/components/docmost-comment-thread";

function DocmostCommentThreadDemoPage() {
  return (
    <div
      className="fixed inset-0 overflow-auto bg-[#f8f9fa] dark:bg-[#1f1f1f]"
      style={{ WebkitFontSmoothing: "antialiased" }}
    >
      <div className="relative p-4">
        {/* The side panel's tab underline above the card. */}
        <div
          aria-hidden="true"
          className="absolute top-[5px] left-4 h-px w-[286px] bg-[#dee2e6] dark:bg-[#424242]"
        >
          <div className="absolute -top-px left-[29px] h-0.5 w-[100px] bg-[#0b60d8]" />
        </div>
        <CommentThread />
      </div>
    </div>
  );
}

// The Component tab frames this 1440x900 page at the part's place in the captured screen, so on
// desktop the content is moved there.
export default function DocmostCommentThreadDemo() {
  return (
    <div className="contents md:[&>*]:left-[1106px] md:[&>*]:top-[155px]">
      <DocmostCommentThreadDemoPage />
    </div>
  );
}
