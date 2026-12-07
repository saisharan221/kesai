// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa delete prompt kit: a product header with a Delete button on Medusa's subtle
// page colour. The prompt opens on load (?closed: not), as the admin shows it after ⋯ → Delete.
// The page around the kit uses Medusa's subtle and base colours as plain values (the kit itself
// brings only the tokens its own classes use).
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/medusa-button";
import { usePrompt } from "@/components/medusa-prompt";

export default function MedusaPromptDialogDemo() {
  const prompt = usePrompt();
  const trigger = useRef<HTMLButtonElement>(null);
  const [last, setLast] = useState<string | null>(null);
  const ask = async () => {
    const ok = await prompt({
      title: "Are you sure?",
      description:
        "You are about to delete the product Ashby Tea Towel. This action cannot be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
      returnFocus: trigger.current,
    });
    setLast(ok ? "Deleted (not really: this is a demo)" : "Kept");
  };
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) void ask();
  }, []);
  return (
    <div className="fixed inset-0 bg-[#fafafa] p-3 text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <div className="mx-auto mt-24 flex max-w-[720px] items-center justify-between rounded-lg border border-[#e4e4e7] bg-white px-6 py-4 dark:border-white/10 dark:bg-[#212124]">
        <h1 className="font-sans text-lg font-medium">Ashby Tea Towel</h1>
        <Button ref={trigger} variant="danger" size="small" data-kesai-trigger onClick={ask}>
          Delete product
        </Button>
      </div>
      {last && (
        <p className="in-data-kesai-embed:hidden mx-auto mt-3 max-w-[720px] text-[13px] text-[#52525b] dark:text-[#a1a1aa]">
          {last}
        </p>
      )}
    </div>
  );
}
