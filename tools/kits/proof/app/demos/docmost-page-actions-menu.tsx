// Demo for the Docmost page actions menu kit, written by the clean-room builder (no Docmost
// code): a page header's "…" button at the top right with its menu open over the page, whose
// callout and table sit where the capture has them.
import { PageActionsMenu } from "@/components/docmost-page-actions-menu";

function DocmostPageActionsMenuDemoPage() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white antialiased dark:bg-[#242424] dark:text-[#c9c9c9]">
      <main className="relative flex min-h-[660px] items-start justify-end px-6 pt-[54px]">
        <h1 className="sr-only">Page actions</h1>
        {/* The page under the menu; x is measured from the menu's left edge (254px from the right). */}
        <div aria-hidden className="absolute inset-y-0 right-[146px] hidden w-[144px] md:block">
          <div className="absolute top-[297px] right-0 left-0 h-12 bg-[#e7f5ff] dark:bg-[#1c2b3a]" />
          <div className="absolute top-[550px] right-0 left-0 h-[33px] border-y border-[#ced4da] bg-[#f1f3f5] dark:border-[#8a8a8a] dark:bg-[#3b3b3b]" />
          <div className="absolute top-[615px] right-0 left-0 border-t border-[#ced4da] dark:border-[#8a8a8a]" />
          <div className="absolute top-[649px] right-0 left-0 border-t border-[#ced4da] dark:border-[#8a8a8a]" />
        </div>
        <div className="relative">
          <PageActionsMenu defaultOpen />
        </div>
      </main>
    </div>
  );
}

// The Component tab frames this 1440x900 page at the part's place in the captured screen, so on
// desktop the content is moved there.
export default function DocmostPageActionsMenuDemo() {
  return (
    <div className="contents md:[&>*]:left-[-24px] md:[&>*]:right-[24px] md:[&>*]:top-[13.5px]">
      <DocmostPageActionsMenuDemoPage />
    </div>
  );
}
