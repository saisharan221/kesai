// Demo for the Formbricks distribute dialog kit, written by the clean-room builder (no Formbricks
// code): a survey summary header with the Distribute button. The dialog starts closed; with
// ?state=… (the web page's "See it") or ?open it starts open.
import { ShareModal } from "@/components/formbricks-share-modal";

export default function FormbricksShareModalDemo() {
  const params = new URLSearchParams(location.search);
  return (
    <main
      className="fixed inset-0 bg-[#f8fafc] font-[ui-sans-serif,system-ui,sans-serif]"
      style={{ WebkitFontSmoothing: "auto", MozOsxFontSmoothing: "auto" }}
    >
      <div className="flex items-center justify-between p-6">
        <h1 className="text-2xl font-semibold text-[#0f172a]">Quarterly NPS</h1>
        <ShareModal defaultOpen={params.has("state") || params.has("open")} />
      </div>
    </main>
  );
}
