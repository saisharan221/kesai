// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Langfuse prompt-versions kit. Made-up data.
import { useState } from "react";
import { PromptVersions } from "@/components/langfuse-prompt-versions";

const meta = "07/12/2026, 18:55:47 by API";
const VERSIONS = [
  { version: 5, message: "Try the tide table", meta, labels: ["latest", "staging"] },
  { version: 4, message: "Hand off when unsure", meta, labels: ["production"] },
  { version: 3, message: "Shorter replies", meta },
  { version: 2, message: "Ground answers in the notes", meta },
  { version: 1, message: "First draft", meta },
];

export default function LangfusePromptVersionsDemo() {
  const [selected, setSelected] = useState(5);
  return (
    <div className="langfuse-ui fixed inset-0 overflow-auto bg-lf-background md:pt-[181px] md:pl-[216px]">
      <PromptVersions versions={VERSIONS} selected={selected} onSelect={setSelected} />
    </div>
  );
}
