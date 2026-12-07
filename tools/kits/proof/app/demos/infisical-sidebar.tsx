// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Infisical project sidebar kit, on Secrets. Links only change the current row.
import { Activity, Blocks, BookCheck, Box, FileText, Settings, Shield } from "lucide-react";
import { useState } from "react";
import { ProjectSidebar } from "@/components/infisical-sidebar";

export default function InfisicalSidebarDemo() {
  const [path, setPath] = useState("/secrets");
  return (
    <div className="infisical-ui fixed inset-0 flex bg-[#f5f5f5] pt-12 dark:bg-[#1a1a1d]">
      <ProjectSidebar
        currentPath={path}
        items={[
          { label: "Secrets", href: "/secrets", icon: <Box /> },
          { label: "Access Control", href: "/access", icon: <Shield /> },
          { label: "Integrations", href: "/integrations", icon: <Blocks /> },
          { label: "Insights", href: "/insights", icon: <Activity /> },
          { label: "Approvals", href: "/approvals", icon: <BookCheck /> },
        ]}
        admin={[
          { label: "Audit Logs", href: "/audit-logs", icon: <FileText /> },
          { label: "Settings", href: "/settings", icon: <Settings />, nested: true },
        ]}
        renderLink={({ href, ...props }) => (
          <a
            {...props}
            data-kesai-target={href === "/integrations" ? "hover" : undefined}
            href={`#${href}`}
            onClick={(e) => {
              e.preventDefault();
              setPath(href);
            }}
          />
        )}
      />
    </div>
  );
}
