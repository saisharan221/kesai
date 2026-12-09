// Demo for the Excalidraw toolbar kit: an empty canvas with the toolbar where the editor puts
// it, 16px from the top and centred. The host owns the active tool and the lock.
// ?bare renders <Toolbar /> with no props (what a fresh install gets); ?host uses theme="host".
import { useState } from "react";
import { Toolbar, type ToolType } from "@/components/excalidraw-toolbar";

export default function ExcalidrawToolbarDemo() {
  const params = new URLSearchParams(location.search);
  const [tool, setTool] = useState<ToolType>("selection");
  const [locked, setLocked] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const theme = params.has("host") ? "host" : "excalidraw";
  return (
    <div className="fixed inset-0 bg-white dark:bg-[#121212]">
      <div className="flex justify-center pt-4">
        {params.has("bare") ? (
          <Toolbar theme={theme} />
        ) : (
          <Toolbar
            activeTool={tool}
            onActiveToolChange={setTool}
            locked={locked}
            onLockedChange={setLocked}
            extraToolsOpen={moreOpen}
            onExtraToolsToggle={() => setMoreOpen((open) => !open)}
            theme={theme}
          />
        )}
      </div>
      {moreOpen && (
        <p className="in-data-kesai-embed:hidden mx-auto mt-3 w-fit rounded-lg border px-3 py-2 text-sm text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
          More tools opens your own menu here. Excalidraw's dropdown is a separate part.
        </p>
      )}
    </div>
  );
}
