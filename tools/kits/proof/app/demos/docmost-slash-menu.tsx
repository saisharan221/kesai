// Demo for the Docmost slash menu kit, written by the clean-room builder (no Docmost code):
// an empty page with "/" typed on a line and the menu open under it.
import { SlashMenu } from "@/components/docmost-slash-menu";

export default function DocmostSlashMenuDemo() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white antialiased dark:bg-[#242424] dark:text-[#c9c9c9]">
      <main className="mx-auto w-[292px] max-w-full pt-[120px]">
        <h1 className="sr-only">Slash command menu</h1>
        <SlashMenu defaultValue="/" />
      </main>
    </div>
  );
}
