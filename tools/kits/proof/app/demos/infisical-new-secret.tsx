// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Infisical new secret sheet kit, open on load (?closed: not). Made-up data.
import { useEffect, useState } from "react";
import { NewSecretSheet } from "@/components/infisical-new-secret";

export default function InfisicalNewSecretDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("");
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
    // The captured "filled" state has focus in the first field, Environments.
    const mark = new MutationObserver(() =>
      document
        .querySelector('input[aria-label="Add an environment"]')
        ?.setAttribute("data-kesai-target", "filled"),
    );
    mark.observe(document.body, { childList: true, subtree: true });
    return () => mark.disconnect();
  }, []);
  return (
    <div className="infisical-ui fixed inset-0 bg-[#f5f5f5] p-8 dark:bg-[#1a1a1d]">
      <NewSecretSheet
        open={open}
        onOpenChange={setOpen}
        environments={["Development", "Staging", "Production"]}
        selected={["Development"]}
        onCreate={(s) => setLast(s.name)}
      />
      <p className="mt-4 text-sm">{last ? `Created ${last}` : ""}</p>
    </div>
  );
}
