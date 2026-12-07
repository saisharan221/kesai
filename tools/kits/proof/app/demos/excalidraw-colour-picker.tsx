// Demo for the Excalidraw colour-picker kit: the editor's shape-properties island with its Stroke
// row (quick colours, then the swatch that opens the picker), where the editor puts it (the
// island 16px from the left at 76px, 200px wide), so the popover opens where the editor's does. The
// picker is open on load (?closed to start closed). ?bare renders <ColorPicker label="Stroke" />
// with no props (what a fresh install gets); ?host uses theme="host".
import { useState } from "react";
import { ColorPicker } from "@/components/excalidraw-color-picker";

export default function ExcalidrawColourPickerDemo() {
  const params = new URLSearchParams(location.search);
  const [color, setColor] = useState("#1e1e1e");
  const [open, setOpen] = useState(() => !params.has("closed"));
  const theme = params.has("host") ? "host" : "excalidraw";
  return (
    <div className="fixed inset-0 bg-white dark:bg-[#121212]">
      <div
        className={
          theme === "host"
            ? "absolute top-[76px] left-4 w-[200px] rounded-lg border bg-popover p-3 text-popover-foreground"
            : "absolute top-[76px] left-4 w-[200px] rounded-lg bg-white p-3 font-[Assistant,system-ui,sans-serif] text-[#1b1b1f] shadow-[0px_0px_0.93px_0px_rgba(0,0,0,0.17),0px_0px_3.13px_0px_rgba(0,0,0,0.08),0px_7px_14px_0px_rgba(0,0,0,0.05)] dark:bg-[#232329] dark:text-[#e3e3e8]"
        }
      >
        <h3 className="mb-1 text-[0.75rem] leading-[normal] font-normal">Stroke</h3>
        {params.has("bare") ? (
          <ColorPicker label="Stroke" theme={theme} />
        ) : (
          <ColorPicker
            label="Stroke"
            type="elementStroke"
            color={color}
            onChange={setColor}
            open={open}
            onOpenChange={setOpen}
            theme={theme}
          />
        )}
      </div>
    </div>
  );
}
