// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Appsmith invite dialog kit, on made-up data.
import "./appsmith-font";
import { useEffect, useState } from "react";
import { InviteModal } from "@/components/appsmith-invite-modal";

const MEMBERS = [{ initials: "MQ", name: "Mara Quill", role: "Administrator" }];

export default function Demo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="appsmith-ui fixed inset-0 bg-white p-3">
      <InviteModal
        workspace="Quillmark Bindery"
        members={MEMBERS}
        roles={["Administrator", "Developer", "App Viewer"]}
        open={open}
        onOpenChange={setOpen}
        trigger={
          <button
            type="button"
            data-kesai-trigger
            className="rounded border border-[#cdd5df] px-3 py-1.5 text-sm"
          >
            Share
          </button>
        }
      />
    </div>
  );
}
