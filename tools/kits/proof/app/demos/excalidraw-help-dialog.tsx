// Demo for the Excalidraw help-dialog kit: an empty canvas with the editor's Help button in the
// bottom-right corner, the dialog open on load (?closed to start closed). "?" toggles it.
import { useCallback, useState } from "react";
import { HelpButton, HelpDialog, useHelpDialogShortcut } from "@/components/excalidraw-help-dialog";

export default function ExcalidrawHelpDialogDemo() {
  const [open, setOpen] = useState(() => !new URLSearchParams(location.search).has("closed"));
  const toggle = useCallback(() => setOpen((o) => !o), []);
  useHelpDialogShortcut(toggle);
  return (
    <div className="fixed inset-0 bg-white font-(family-name:--excalidraw-ui-font) text-(--excalidraw-text) dark:bg-[#121212]">
      <div className="absolute right-4 bottom-4">
        <HelpButton onClick={toggle} />
      </div>
      {open && <HelpDialog onClose={() => setOpen(false)} />}
    </div>
  );
}
