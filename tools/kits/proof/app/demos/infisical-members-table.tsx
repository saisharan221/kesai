// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Infisical members table kit: one made-up admin, as in the captured project.
import { useEffect } from "react";
import { MembersTable } from "@/components/infisical-members-table";

export default function InfisicalMembersTableDemo() {
  // Tells the check which field the captured "filled" state typed into.
  useEffect(() => {
    const search = document.querySelector("[data-kesai-input]");
    search?.setAttribute("data-kesai-target", "filled");
    search?.setAttribute("data-kesai-fill", "admin");
  }, []);
  return (
    <div className="infisical-ui fixed inset-0 overflow-auto bg-[#f5f5f5] dark:bg-[#1a1a1d]">
      <div className="mx-6 pt-[288px] md:mr-10 md:ml-[296px] md:pt-[256px]">
        <MembersTable
          members={[{ name: "Admin User", email: "admin@kesai.example", role: "admin" }]}
        />
      </div>
    </div>
  );
}
