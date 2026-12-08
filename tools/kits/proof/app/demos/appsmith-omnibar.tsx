// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Appsmith omnibar kit, on made-up data.
import "./appsmith-font";
import { useEffect, useState } from "react";
import { Omnibar } from "@/components/appsmith-omnibar";

const CATEGORIES = [
  {
    title: "Navigate",
    description: "Navigate to any page, widget or file across this project.",
    shortcut: "⌘ P",
  },
  { title: "Create new", description: "Create a new query, API or JS Object", shortcut: "⌘ ⇪ +" },
];
const ENTITIES = [
  { name: "data_table", page: "Customers" },
  { name: "update_form", page: "Customers" },
  { name: "SelectQuery", page: "Customers" },
];

export default function Demo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="appsmith-ui fixed inset-0 bg-white p-3">
      <Omnibar
        categories={CATEGORIES}
        entities={ENTITIES}
        open={open}
        onOpenChange={setOpen}
        trigger={
          <button
            type="button"
            data-kesai-trigger
            className="rounded border border-[#cdd5df] px-3 py-1.5 text-sm"
          >
            Search
          </button>
        }
      />
    </div>
  );
}
