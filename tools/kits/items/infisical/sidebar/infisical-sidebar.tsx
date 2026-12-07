"use client";

// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Infisical Inc.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Source: the project sidebar (frontend/src/layouts/ProjectLayout, its secret manager nav) on the
// v3 Sidebar (frontend/src/components/v3/generic/Sidebar/Sidebar.tsx).
// Fixed: two muted labels fail contrast (color-contrast), and the list isn't in a navigation
// landmark. Here the labels take the label colour in a named <nav>.
//
// Usage:
//
//   <ProjectSidebar items={[{ label: "Secrets", href: "/secrets", icon: <Box /> }]}
//     currentPath="/secrets" />
import { ChevronDown, ChevronLeft, ChevronRight, PanelLeft } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { cn } from "@/components/infisical-ui";

export interface SidebarItem {
  label: string;
  href: string;
  icon: ReactNode;
  /** Draws a chevron: the item leads to its own list. */
  nested?: boolean;
}

export interface ProjectSidebarProps {
  items: SidebarItem[];
  admin?: SidebarItem[];
  currentPath: string;
  backHref?: string;
  renderLink?: (props: ComponentProps<"a"> & { href: string }) => ReactNode;
  className?: string;
}

export function ProjectSidebar({
  items,
  admin = [],
  currentPath,
  backHref = "/projects",
  renderLink = (props) => <a {...props} />,
  className,
}: ProjectSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [adminOpen, setAdminOpen] = useState(true);
  const row = (item: SidebarItem) => {
    const current = currentPath === item.href;
    return (
      <li key={item.href}>
        {renderLink({
          href: item.href,
          "aria-current": current ? "page" : undefined,
          "aria-label": collapsed ? item.label : undefined,
          className: cn(
            "flex h-10 w-full items-center gap-2 overflow-hidden whitespace-nowrap border-transparent border-l-2 px-4 text-sm outline-hidden hover:bg-inf-foreground/[0.025] hover:text-inf-foreground focus-visible:ring-2 focus-visible:ring-inf-ring focus-visible:ring-inset [&>svg]:size-4 [&>svg]:shrink-0",
            current
              ? "border-l-inf-project bg-inf-foreground/5 font-medium text-inf-foreground [&>svg:first-child]:text-inf-project"
              : "text-inf-label",
          ),
          children: (
            <>
              {item.icon}
              {collapsed ? null : <span>{item.label}</span>}
              {item.nested && !collapsed ? (
                <ChevronRight aria-hidden className="ml-auto opacity-50" />
              ) : null}
            </>
          ),
        })}
      </li>
    );
  };

  return (
    <nav
      data-kesai-part="sidebar"
      aria-label="Project"
      className={cn(
        "infisical-ui flex h-full flex-col overflow-hidden border-inf-border border-r bg-inf-sidebar dark:bg-linear-to-r dark:from-inf-project/5 dark:to-transparent",
        collapsed ? "w-14" : "w-64",
        className,
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-auto">
        {renderLink({
          href: backHref,
          "aria-label": collapsed ? "Projects" : undefined,
          className:
            "flex h-10 shrink-0 items-center gap-1 px-4 font-medium text-inf-label text-xs outline-hidden hover:text-inf-foreground focus-visible:ring-2 focus-visible:ring-inf-ring focus-visible:ring-inset",
          children: (
            <>
              <ChevronLeft aria-hidden className="size-4" />
              {collapsed ? null : <span>Projects</span>}
            </>
          ),
        })}
        <ul>{items.map(row)}</ul>
        {admin.length ? (
          <div className="mt-3">
            <button
              type="button"
              aria-expanded={adminOpen}
              onClick={() => setAdminOpen(!adminOpen)}
              className="flex h-7 w-full cursor-pointer items-center gap-1 px-4 font-medium text-inf-label text-xs tracking-wide outline-hidden focus-visible:ring-2 focus-visible:ring-inf-ring focus-visible:ring-inset"
            >
              <span className={cn("truncate", collapsed && "sr-only")}>Administration</span>
              <ChevronDown
                aria-hidden
                className={cn("size-3 shrink-0", !adminOpen && "-rotate-90")}
              />
            </button>
            {adminOpen ? <ul>{admin.map(row)}</ul> : null}
          </div>
        ) : null}
      </div>
      <div className="border-inf-border border-t p-2">
        <button
          type="button"
          aria-label="Toggle sidebar"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-8 w-full cursor-pointer items-center justify-center rounded-[6px] outline-0 hover:bg-inf-foreground/10 focus-visible:ring-2 focus-visible:ring-inf-ring"
        >
          <PanelLeft aria-hidden className="size-4" />
        </button>
      </div>
    </nav>
  );
}
