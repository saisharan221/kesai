// The Twenty kit in a stock shadcn host, the way a fresh install sees it: no groups, items or
// run handlers, only the trigger and the menu (written by the clean-room builder).
// ?closed starts closed; ?host uses theme="host" (the host's shadcn tokens).
import { useState } from "react";
import { CommandMenu, CommandMenuTrigger } from "@/components/twenty-command-menu";

export default function TwentyCommandMenuBare() {
  const params = new URLSearchParams(location.search);
  const [open, setOpen] = useState(!params.has("closed"));
  const [last, setLast] = useState("");
  return (
    <div className="flex h-dvh">
      <main className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex items-center gap-2">
          <h1 className="in-data-kesai-embed:invisible text-lg font-semibold">Host app</h1>
          <button type="button" className="ml-auto rounded-md border px-2 py-1 text-sm">
            Filter
          </button>
          <CommandMenuTrigger open={open} onClick={() => setOpen((o) => !o)} />
        </div>
        <p className="in-data-kesai-embed:hidden text-sm text-muted-foreground">
          Last run: {last || "nothing yet"}
        </p>
      </main>
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        onRun={(value) => setLast(value)}
        theme={params.has("host") ? "host" : "twenty"}
      />
    </div>
  );
}
