// Demo for the Docmost search kit, written by the clean-room builder (no Docmost code): the
// dialog open over an empty page, with "check" already typed.
import { SearchSpotlight } from "@/components/docmost-search-spotlight";

export default function DocmostSearchSpotlightDemo() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white antialiased dark:bg-[#242424]">
      <main className="p-4">
        <h1 className="sr-only">Search</h1>
        <SearchSpotlight defaultOpen defaultQuery="check" />
      </main>
    </div>
  );
}
