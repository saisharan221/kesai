// Demo for the Docmost page actions menu kit, written by the clean-room builder (no Docmost
// code): a page header's "…" button at the top right with its menu open.
import { PageActionsMenu } from "@/components/docmost-page-actions-menu";

export default function DocmostPageActionsMenuDemo() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white antialiased dark:bg-[#242424] dark:text-[#c9c9c9]">
      <main className="flex min-h-[660px] items-start justify-end px-6 pt-[54px]">
        <h1 className="sr-only">Page actions</h1>
        <PageActionsMenu defaultOpen />
      </main>
    </div>
  );
}
