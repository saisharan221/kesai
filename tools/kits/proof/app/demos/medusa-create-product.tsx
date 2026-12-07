// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa create-product kit: the fictional Halden & Moss store's products list with
// its Create button; the modal opens on load (?closed: not). Nothing is saved: submitting shows
// what would be sent. The page uses Medusa's colours as plain values (the kit brings only the
// tokens its own classes use).
import { useEffect, useRef, useState } from "react";
import { CreateProductModal } from "@/components/medusa-create-product";
import { Button } from "@/components/medusa-ui";

export default function MedusaCreateProductDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const create = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="fixed inset-0 bg-[#fafafa] p-2 font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <div className="flex items-center justify-between rounded-lg border border-[#e4e4e7] bg-white px-6 py-4 dark:border-white/10 dark:bg-[#212124]">
        <h1 className="text-lg font-medium">Products</h1>
        <Button
          ref={create}
          variant="secondary"
          size="small"
          data-kesai-trigger
          onClick={() => setOpen(true)}
        >
          Create
        </Button>
      </div>
      {last && (
        <p className="in-data-kesai-embed:hidden mt-3 px-2 text-[#52525b] dark:text-[#a1a1aa]">
          {last}
        </p>
      )}
      <CreateProductModal
        open={open}
        onOpenChange={setOpen}
        onSubmit={(data, intent) => {
          setLast(
            `${intent === "draft" ? "Draft" : "Product"}: ${data.get("title")} (a demo: nothing is saved)`,
          );
          setOpen(false);
        }}
        organize={
          <p className="txt-small text-ui-fg-subtle">
            Type, collection, categories and tags go here.
          </p>
        }
        variants={
          <p className="txt-small text-ui-fg-subtle">Options, variants and their prices go here.</p>
        }
      />
    </div>
  );
}
