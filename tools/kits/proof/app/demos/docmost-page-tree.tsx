// Demo for the Docmost page tree kit: the tree alone on the sidebar's background.
import { PageTree } from "@/components/docmost-page-tree";

function DocmostPageTreeDemoPage() {
  return (
    <div
      className="fixed inset-0 overflow-auto bg-[#f8f9fa] dark:bg-[#1f1f1f]"
      style={{ WebkitFontSmoothing: "antialiased" }}
    >
      <div className="w-[350px] pt-4 pl-2.5 md:w-[290px]">
        {/* The bottom of the sidebar's "Pages" header, as it sits above the tree. */}
        <p aria-hidden="true" className="h-0 -translate-y-[17px] pl-2 text-xs text-[#868e96]">
          Pages
        </p>
        <PageTree />
      </div>
    </div>
  );
}

// The Component tab frames this 1440x900 page at the part's place in the captured screen, so on
// desktop the content is moved there.
export default function DocmostPageTreeDemo() {
  return (
    <div className="contents md:[&>*]:top-[245px]">
      <DocmostPageTreeDemoPage />
    </div>
  );
}
