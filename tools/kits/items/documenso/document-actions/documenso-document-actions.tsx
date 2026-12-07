"use client";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// The ⋯ button at the end of a documents-table row and the menu it opens: an "Action" group
// (Edit, Rename, Download, Duplicate, Save as Template, Move to Folder, Delete) and a "Share"
// group (Signing Links, Share Signing Card; turned off for a draft). Built from a written spec on
// Radix Dropdown Menu (the primitive under shadcn's dropdown-menu).
//
// Usage — works with no props (fictional draft "Venue hire agreement – Saltmarsh Hall"):
//
//   import { DocumentActionsMenu } from "@/components/documenso-document-actions";
//   <DocumentActionsMenu
//     document={{ id: "doc_42", title: "Studio lease renewal 2027", status: "pending" }}
//     onAction={(id, doc) => console.log(id, doc.id)}
//   />
//
// Choosing an item calls `onAction(id, document)`, dispatches a bubbling `kesai:run` CustomEvent
// on `document` with `detail: { value: id }`, and closes the menu; focus goes back to the ⋯.
// Pass `items` to replace the list (each `{ id, label, icon, group, disabled? }`).
//
// Styling ships with the kit as scoped --kda-* variables (light; dark under `.dark` on <html> or
// the system preference), so the host's shadcn tokens don't restyle it.
// Fix over the original: the ⋯ button is named "More actions for <title>".

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import {
  Copy,
  Download,
  FileInput,
  FolderInput,
  type LucideIcon,
  MoreHorizontal,
  Pencil,
  Share,
  SquarePen,
  Trash2,
} from "lucide-react";
import * as React from "react";

export type DocumentStatus = "draft" | "pending" | "completed" | "rejected";

export interface ActionDocument {
  id: string;
  title: string;
  status: DocumentStatus;
}

export type DocumentActionGroup = "action" | "share";

export interface DocumentActionItem {
  id: string;
  label: string;
  icon: LucideIcon;
  group: DocumentActionGroup;
  disabled?: boolean;
}

export const exampleDocument: ActionDocument = {
  id: "doc_venue_hire",
  title: "Venue hire agreement – Saltmarsh Hall",
  status: "draft",
};

/** The menu's items for a document: both Share items are off while it is a draft. */
export function documentActionItems(doc: ActionDocument): DocumentActionItem[] {
  const draft = doc.status === "draft";
  return [
    { id: "edit", label: "Edit", icon: SquarePen, group: "action" },
    { id: "rename", label: "Rename", icon: Pencil, group: "action" },
    { id: "download", label: "Download", icon: Download, group: "action" },
    { id: "duplicate", label: "Duplicate", icon: Copy, group: "action" },
    { id: "save-as-template", label: "Save as Template", icon: FileInput, group: "action" },
    { id: "move-to-folder", label: "Move to Folder", icon: FolderInput, group: "action" },
    { id: "delete", label: "Delete", icon: Trash2, group: "action" },
    { id: "signing-links", label: "Signing Links", icon: Copy, group: "share", disabled: draft },
    {
      id: "share-signing-card",
      label: "Share Signing Card",
      icon: Share,
      group: "share",
      disabled: draft,
    },
  ];
}

const GROUP_LABELS: Record<DocumentActionGroup, string> = { action: "Action", share: "Share" };

export interface DocumentActionsMenuProps {
  document?: ActionDocument;
  /** Replace the default items. */
  items?: DocumentActionItem[];
  onAction?: (id: string, document: ActionDocument) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * How the menu lines up with the ⋯ (default "start", as captured: it starts at the ⋯'s left
   * edge and slides left to stay on screen, so at the end of a row it meets the window's edge).
   */
  align?: "start" | "center" | "end";
  /**
   * Where the open menu mounts. Default: the ⋯'s nearest landmark (main, a region, a dialog…),
   * so the menu stays inside the page's landmarks; else <body>.
   */
  container?: HTMLElement | null;
  /** Load Inter from Google Fonts (default true). */
  loadFonts?: boolean;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kda-bg: #ffffff;
  --kda-border: #e2e8f0;
  --kda-text: #0f172a;
  --kda-hl-bg: #f1f5f9;
  --kda-hl-text: #0f172a;
  --kda-ring: #3f7a14;`;

const VARS_DARK = `
  --kda-bg: #262626;
  --kda-border: #474747;
  --kda-text: #e6e6e6;
  --kda-hl-bg: #474747;
  --kda-hl-text: #a2e771;
  --kda-ring: #a2e771;`;

const CSS = `
.kda {${VARS_LIGHT}
  --kda-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.dark .kda {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .kda {${VARS_DARK}
  }
}
.kda, .kda * { box-sizing: border-box; }
.kda-trigger {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 32px; height: 32px; padding: 0; margin: 0;
  border: 0; border-radius: 6px; background: transparent; color: var(--kda-text);
  cursor: pointer; transition: background-color 150ms, color 150ms;
}
.kda-trigger:hover { background: var(--kda-hl-bg); color: var(--kda-hl-text); }
.kda-trigger svg { width: 16px; height: 16px; }
.kda-trigger:focus { outline: none; }
.kda-trigger:focus-visible { outline: 2px solid var(--kda-ring); outline-offset: 2px; }
.kda-menu {
  z-index: 50; width: 208px; padding: 4px; overflow: hidden;
  background: var(--kda-bg); color: var(--kda-text);
  border: 1px solid var(--kda-border); border-radius: 6px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
  font-family: var(--kda-font); font-size: 16px; line-height: 24px;
  transform-origin: var(--radix-dropdown-menu-content-transform-origin);
}
.kda-menu:focus { outline: none; }
@media (prefers-reduced-motion: no-preference) {
  .kda-menu[data-state="open"] { animation: kda-in 150ms ease-out; }
  .kda-menu[data-state="closed"] { animation: kda-out 150ms ease-in forwards; }
}
@keyframes kda-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
@keyframes kda-out { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.95); } }
.kda-label {
  margin: 0; padding: 6px 8px; font-size: 14px; line-height: 20px; font-weight: 600;
  cursor: default; user-select: none;
}
.kda-item {
  position: relative; display: flex; align-items: center; gap: 8px;
  height: 32px; padding: 6px 8px; border-radius: 4px;
  font-size: 14px; line-height: 20px; font-weight: 400;
  color: var(--kda-text); cursor: default; user-select: none; outline: none;
  transition: background-color 150ms, color 150ms;
}
.kda-item svg { width: 16px; height: 16px; flex: none; }
.kda-item[data-highlighted], .kda-item:hover:not([data-disabled]) {
  background: var(--kda-hl-bg); color: var(--kda-hl-text);
}
.kda-item[data-disabled] { opacity: 0.5; pointer-events: none; }
/* A ring only while the keyboard drives the menu; the pointer gets the fill alone. */
.kda-menu[data-kbd] .kda-item:focus-visible { box-shadow: inset 0 0 0 1px var(--kda-ring); }
`;

const FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";

function useKitStyles(loadFonts: boolean) {
  React.useInsertionEffect(() => {
    if (!document.getElementById("kda-styles")) {
      const style = document.createElement("style");
      style.id = "kda-styles";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (loadFonts && !document.getElementById("kda-fonts")) {
      const link = document.createElement("link");
      link.id = "kda-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_HREF;
      document.head.appendChild(link);
    }
  }, [loadFonts]);
}

/* -------------------------------------------------------------------------- */
/* Menu                                                                       */
/* -------------------------------------------------------------------------- */

export function DocumentActionsMenu({
  document: doc = exampleDocument,
  items,
  onAction,
  open,
  defaultOpen,
  onOpenChange,
  align = "start",
  container,
  loadFonts = true,
  className,
}: DocumentActionsMenuProps) {
  useKitStyles(loadFonts);
  const uid = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const [kbd, setKbd] = React.useState(false);
  // Resolved after mount, before paint: the portal waits for it, so a menu that is open on load
  // mounts once, in the right place.
  const [landmark, setLandmark] = React.useState<HTMLElement | null | undefined>(undefined);
  React.useLayoutEffect(() => {
    setLandmark(
      triggerRef.current?.closest<HTMLElement>(
        'main, [role="main"], [role="region"], section[aria-label], section[aria-labelledby], aside, [role="dialog"], dialog',
      ) ?? null,
    );
  }, []);
  const mountIn = container !== undefined ? container : landmark;
  const list = items ?? documentActionItems(doc);
  const groups = (["action", "share"] as const)
    .map((g) => ({ group: g, items: list.filter((i) => i.group === g) }))
    .filter((g) => g.items.length > 0);

  const run = (id: string) => {
    onAction?.(id, doc);
    document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value: id } }));
  };

  return (
    <DropdownMenuPrimitive.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      modal={false}
    >
      <span
        className={["kda", className].filter(Boolean).join(" ")}
        style={{ display: "contents" }}
      >
        <DropdownMenuPrimitive.Trigger
          ref={triggerRef}
          className="kda-trigger"
          onKeyDown={() => setKbd(true)}
          onPointerDown={() => setKbd(false)}
          aria-label={`More actions for ${doc.title}`}
          data-kesai-trigger=""
        >
          <MoreHorizontal aria-hidden="true" strokeWidth={2} />
        </DropdownMenuPrimitive.Trigger>
      </span>
      {mountIn !== undefined && (
        <DropdownMenuPrimitive.Portal container={mountIn ?? undefined}>
          <DropdownMenuPrimitive.Content
            className="kda kda-menu"
            data-kbd={kbd ? "" : undefined}
            onKeyDown={() => setKbd(true)}
            onPointerMove={(e) => {
              if (e.pointerType === "mouse") setKbd(false);
            }}
            data-kesai-part="document-actions"
            side="bottom"
            align={align}
            sideOffset={4}
            collisionPadding={0}
          >
            {groups.map(({ group, items: groupItems }) => {
              const labelId = `${uid}-${group}`;
              return (
                <DropdownMenuPrimitive.Group key={group} aria-labelledby={labelId}>
                  <DropdownMenuPrimitive.Label id={labelId} className="kda-label">
                    {GROUP_LABELS[group]}
                  </DropdownMenuPrimitive.Label>
                  {groupItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <DropdownMenuPrimitive.Item
                        key={item.id}
                        className="kda-item"
                        disabled={item.disabled}
                        textValue={item.label}
                        data-kesai-item=""
                        data-kesai-value={item.id}
                        data-kesai-target={item.id === "duplicate" ? "hover" : undefined}
                        onSelect={() => run(item.id)}
                      >
                        <Icon aria-hidden="true" strokeWidth={2} />
                        <span>{item.label}</span>
                      </DropdownMenuPrimitive.Item>
                    );
                  })}
                </DropdownMenuPrimitive.Group>
              );
            })}
          </DropdownMenuPrimitive.Content>
        </DropdownMenuPrimitive.Portal>
      )}
    </DropdownMenuPrimitive.Root>
  );
}

/** The same menu under the kit's file name. */
export const DocumensoDocumentActions = DocumentActionsMenu;
