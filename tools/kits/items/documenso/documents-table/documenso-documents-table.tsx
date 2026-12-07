"use client";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// A team's documents list: one row per document with a select box, when it was created, its
// title (a link), the sender, the recipients as a stack of coloured initials (a button that lists
// them), its status, the action that fits the status (Edit a draft, Download a finished one) and
// a ⋯ menu. Under it a count, a rows-per-page select and page buttons. Ticking rows shows a
// floating bar of bulk actions. Built from a written spec on a plain <table> (as shadcn's table)
// with Radix Dropdown Menu and Popover.
//
// Usage — works with no props (eight fictional documents):
//
//   import { DocumensoDocumentsTable } from "@/components/documenso-documents-table";
//   <DocumensoDocumentsTable
//     documents={rows}
//     onAction={(id, action) => …}   // "edit" | "download" | "duplicate" | "delete"
//     onBulk={(action, ids) => …}    // "move" | "download" | "cancel" | "delete"
//   />
//
// Each row or bulk action also dispatches a bubbling `kesai:run` CustomEvent on `document` with
// `detail: { value: action }`.
//
// Styling ships with the kit as scoped --kdt-* variables (light; dark under `.dark` on <html> or
// the system preference), so the host's shadcn tokens don't restyle it.
// Deviations from the measured look, for WCAG 4.5:1: the initials on three avatar fills are a
// little darker — waiting #985d06 (was #a16207), opened #4461a8 (was #4764ae), done #3f7c14
// (was #4d9619).

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleCheck,
  CircleX,
  Clock,
  Copy,
  Download,
  Ellipsis,
  File,
  FolderInput,
  Minus,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import * as React from "react";

/* -------------------------------------------------------------------------- */
/* Content model and fictional example rows (every name, title and date is made up) */
/* -------------------------------------------------------------------------- */

export type DocumentStatus = "draft" | "pending" | "completed" | "rejected";
/** Where one recipient is: not sent yet, waiting to act, opened, done (signed or a copy), rejected. */
export type RecipientProgress = "unsent" | "waiting" | "opened" | "done" | "rejected";

export interface DocumentRecipient {
  name: string;
  email: string;
  initials: string;
  progress: RecipientProgress;
}

export interface DocumentRow {
  id: string;
  /** A Date, or an ISO string (without a zone it reads as local time). */
  createdAt: Date | string;
  title: string;
  href: string;
  sender: string;
  recipients: DocumentRecipient[];
  status: DocumentStatus;
}

const PEOPLE = {
  JB: { name: "Jonah Bramwell", email: "jonah.bramwell@example.com" },
  IO: { name: "Ines Okafor-Lind", email: "ines.okafor-lind@example.com" },
  SW: { name: "Sam Whitlock", email: "sam.whitlock@example.com" },
  TV: { name: "Tess Varga", email: "tess.varga@example.com" },
  RA: { name: "Rui Achterberg", email: "rui.achterberg@example.com" },
  NF: { name: "Nadia Ferreira-Holm", email: "nadia.ferreira-holm@example.com" },
  OP: { name: "Odile Penhallow", email: "odile.penhallow@example.com" },
} as const;

const r = (initials: keyof typeof PEOPLE, progress: RecipientProgress): DocumentRecipient => ({
  ...PEOPLE[initials],
  initials,
  progress,
});

const row = (
  id: string,
  createdAt: string,
  title: string,
  recipients: DocumentRecipient[],
  status: DocumentStatus,
): DocumentRow => ({
  id,
  createdAt,
  title,
  href: `#doc-${id}`,
  sender: "Mara Quell",
  recipients,
  status,
});

export const exampleDocuments: DocumentRow[] = [
  row(
    "101",
    "2026-12-07T04:56:00",
    "Venue hire agreement – Saltmarsh Hall",
    [r("JB", "unsent"), r("IO", "unsent"), r("SW", "unsent"), r("TV", "done")],
    "draft",
  ),
  row(
    "102",
    "2026-12-06T04:56:00",
    "Photography licence – Spring catalogue",
    [r("JB", "waiting"), r("TV", "done")],
    "pending",
  ),
  row(
    "103",
    "2026-12-04T04:56:00",
    "Freelance services contract – R. Achterberg",
    [r("RA", "opened"), r("SW", "opened")],
    "pending",
  ),
  row("104", "2026-12-03T04:56:00", "Workshop booking terms", [r("NF", "unsent")], "draft"),
  row("105", "2026-12-01T04:56:00", "Studio lease renewal 2027", [r("IO", "rejected")], "rejected"),
  row(
    "106",
    "2026-11-28T04:56:00",
    "Mutual NDA – Copperleaf Labs",
    [r("OP", "done"), r("SW", "done")],
    "completed",
  ),
  row(
    "107",
    "2026-11-25T04:56:00",
    "Equipment loan form – lighting kit",
    [r("NF", "done")],
    "completed",
  ),
  row(
    "108",
    "2026-11-23T04:56:00",
    "Catering quote acceptance",
    [r("OP", "waiting"), r("JB", "opened")],
    "pending",
  ),
];

export type RowAction = "edit" | "download" | "duplicate" | "delete";
export type BulkAction = "move" | "download" | "cancel" | "delete";

export interface DocumensoDocumentsTableProps {
  documents?: DocumentRow[];
  onAction?: (id: string, action: RowAction) => void;
  onBulk?: (action: BulkAction, ids: string[]) => void;
  /** Rows per page to start with (default 10). */
  pageSize?: number;
  pageSizeOptions?: number[];
  /** Locale for the Created column (default "en-US"). */
  locale?: string;
  /** Load Inter from Google Fonts (default true). */
  loadFonts?: boolean;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */

const VARS_LIGHT = `
  --kdt-bg: #ffffff;
  --kdt-text: #0f172a;
  --kdt-muted: #64748b;
  --kdt-border: #e2e8f0;
  --kdt-row-hover: rgba(241, 245, 249, 0.5);
  --kdt-row-selected: #f1f5f9;
  --kdt-check-bg: #ffffff;
  --kdt-ring-avatar: #ffffff;
  --kdt-menu-hover: #f1f5f9;
  --kdt-danger: #dc2626;
  --kdt-draft: #eab308;
  --kdt-pending: #2563eb;
  --kdt-completed: #22c55e;
  --kdt-rejected: #ef4444;
  --kdt-shadow: 0 4px 12px -2px rgba(15, 23, 42, 0.1), 0 2px 4px -2px rgba(15, 23, 42, 0.06);`;

const VARS_DARK = `
  --kdt-bg: #262626;
  --kdt-text: #f7f7f7;
  --kdt-muted: #d9d9d9;
  --kdt-border: #474747;
  --kdt-row-hover: rgba(60, 60, 60, 0.5);
  --kdt-row-selected: #3c3c3c;
  --kdt-check-bg: #262626;
  --kdt-ring-avatar: #474747;
  --kdt-menu-hover: #3c3c3c;
  --kdt-danger: #f87171;
  --kdt-draft: #fef08a;
  --kdt-pending: #93c5fd;
  --kdt-completed: #86efac;
  --kdt-rejected: #fca5a5;
  --kdt-shadow: 0 4px 12px -2px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.3);`;

const CSS = `
.kdt {${VARS_LIGHT}
  --kdt-accent: #a2e771;
  --kdt-accent-hover: #8fd95b;
  --kdt-accent-fg: #162c07;
  --kdt-font: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color-scheme: light;
}
.dark .kdt {${VARS_DARK}
  color-scheme: dark;
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) .kdt {${VARS_DARK}
    color-scheme: dark;
  }
}
.kdt, .kdt * { box-sizing: border-box; }
.kdt {
  color: var(--kdt-text); font-family: var(--kdt-font);
  font-size: 14px; line-height: 20px; -webkit-font-smoothing: antialiased;
}
.kdt :focus { outline: none; }
.kdt :focus-visible { outline: 2px solid var(--kdt-text); outline-offset: 2px; }
.kdt svg { flex: none; }
.kdt-frame {
  width: 100%; overflow-x: auto; border: 1px solid var(--kdt-border); border-radius: 8px;
}
.kdt-table {
  width: 100%; min-width: 1100px; border-collapse: collapse; caption-side: bottom;
  font-size: 14px; line-height: 20px;
}
.kdt-sr {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.kdt-table thead tr { border-bottom: 1px solid var(--kdt-border); }
.kdt-table th {
  height: 48px; padding: 0 16px; text-align: left; vertical-align: middle;
  font-weight: 500; color: var(--kdt-muted); white-space: nowrap;
}
.kdt-table th.kdt-col-select { padding: 0 0 0 16px; }
.kdt-table tbody tr {
  border-bottom: 1px solid var(--kdt-border);
  transition: background-color 150ms;
}
.kdt-table tbody tr:last-child { border-bottom: 0; }
.kdt-table tbody tr:hover { background: var(--kdt-row-hover); }
.kdt-table tbody tr[data-state="selected"] { background: var(--kdt-row-selected); }
.kdt-table td { padding: 16px; vertical-align: middle; }
.kdt-table td.kdt-col-select { padding: 16px 0 16px 16px; }
.kdt-col-select { width: 41px; }
.kdt-col-created { width: 174px; white-space: nowrap; }
.kdt-col-title { width: 335px; }
.kdt-col-sender { width: 155px; }
.kdt-col-recipient { width: 161px; }
.kdt-col-status { width: 145px; }
@media (max-width: 639.98px) {
  .kdt-col-select { width: 33px; }
  .kdt-col-created { width: 169px; }
}
.kdt-check {
  display: grid; place-items: center; width: 16px; height: 16px; padding: 0; margin: 0;
  border: 1px solid var(--kdt-border); border-radius: 4px; background: var(--kdt-check-bg);
  color: var(--kdt-accent-fg); cursor: pointer; vertical-align: middle;
}
.kdt-check[aria-checked="true"], .kdt-check[aria-checked="mixed"] {
  background: var(--kdt-accent); border-color: var(--kdt-accent);
}
.kdt-check svg { width: 12px; height: 12px; stroke-width: 3; }
.kdt-title {
  display: block; max-width: 303px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-weight: 500; color: var(--kdt-text); text-decoration: none; border-radius: 2px;
}
.kdt-title:hover { text-decoration: underline; }
.kdt-stack {
  display: inline-flex; align-items: center; padding: 0; border: 0; background: transparent;
  cursor: pointer; border-radius: 9999px; font: inherit; color: inherit;
}
.kdt-avatar {
  display: grid; place-items: center; width: 40px; height: 40px; border-radius: 9999px;
  box-shadow: 0 0 0 2px var(--kdt-ring-avatar); font-size: 14px; font-weight: 400;
  line-height: 20px; position: relative;
}
.kdt-avatar + .kdt-avatar { margin-left: -12px; }
.kdt-p-unsent { background: #e6e5e2; color: #52514a; }
.kdt-p-waiting { background: #fef08a; color: #985d06; }
.kdt-p-opened { background: #d7e4f3; color: #4461a8; }
.kdt-p-done { background: #e7f9da; color: #3f7c14; }
.kdt-p-rejected { background: #fecaca; color: #991b1b; }
.kdt-status { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.kdt-status svg { width: 16px; height: 16px; }
.kdt-s-draft svg { color: var(--kdt-draft); }
.kdt-s-pending svg { color: var(--kdt-pending); }
.kdt-s-completed svg { color: var(--kdt-completed); }
.kdt-s-rejected svg { color: var(--kdt-rejected); }
.kdt-actions { display: flex; align-items: center; }
.kdt-primary {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  width: 128px; height: 40px; padding: 8px 16px; border: 0; border-radius: 6px;
  background: var(--kdt-accent); color: var(--kdt-accent-fg); cursor: pointer;
  font: inherit; font-weight: 500; transition: background-color 150ms;
}
.kdt-primary:hover { background: var(--kdt-accent-hover); }
.kdt-primary svg { width: 16px; height: 16px; }
.kdt-more {
  display: grid; place-items: center; width: 20px; height: 20px; padding: 0; margin-left: 16px;
  border: 0; background: transparent; color: var(--kdt-text); cursor: pointer; border-radius: 4px;
}
.kdt-more svg { width: 20px; height: 20px; }
.kdt-pager {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 8px 16px; min-height: 32px; margin-top: 16px; padding: 0 8px;
}
.kdt-count { color: var(--kdt-muted); }
.kdt-pager-right { display: flex; align-items: center; gap: 16px; }
.kdt-rows { display: flex; align-items: center; gap: 8px; font-weight: 500; }
.kdt-select-wrap { position: relative; display: inline-flex; }
.kdt-select {
  appearance: none; -webkit-appearance: none; width: 70px; height: 32px; padding: 6px 28px 6px 12px;
  border: 1px solid var(--kdt-border); border-radius: 6px; background: transparent;
  color: var(--kdt-text); font: inherit; font-weight: 400; cursor: pointer;
}
.kdt-select option { background: var(--kdt-bg); color: var(--kdt-text); }
.kdt-select-wrap svg {
  position: absolute; right: 10px; top: 50%; width: 16px; height: 16px; margin-top: -8px;
  opacity: 0.5; pointer-events: none;
}
.kdt-page { font-weight: 500; white-space: nowrap; }
.kdt-nav { display: flex; align-items: center; gap: 8px; }
.kdt-icon-btn {
  display: grid; place-items: center; width: 32px; height: 32px; padding: 0;
  border: 1px solid var(--kdt-border); border-radius: 6px; background: var(--kdt-bg);
  color: var(--kdt-text); cursor: pointer; transition: background-color 150ms;
}
.kdt-icon-btn:hover { background: var(--kdt-menu-hover); }
.kdt-icon-btn:disabled { opacity: 0.5; cursor: default; pointer-events: none; }
.kdt-icon-btn svg { width: 16px; height: 16px; }
@media (max-width: 767.98px) {
  .kdt-pager-right { display: contents; }
  .kdt-pager { justify-content: flex-start; }
  .kdt-count { flex: 1 1 auto; }
  .kdt-page-line { display: flex; align-items: center; gap: 24px; width: 100%; }
  .kdt-edge { display: none; }
}
@media (min-width: 768px) { .kdt-page-line { display: flex; align-items: center; gap: 32px; } }
.kdt-bulk {
  position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 40;
  display: flex; align-items: center; gap: 4px; height: 44px; padding: 0 8px 0 12px;
  max-width: calc(100vw - 32px); overflow-x: auto;
  background: var(--kdt-bg); border: 1px solid var(--kdt-border); border-radius: 8px;
  box-shadow: var(--kdt-shadow); white-space: nowrap;
}
.kdt-badge {
  display: grid; place-items: center; min-width: 20px; height: 20px; padding: 0 5px;
  border-radius: 4px; background: var(--kdt-accent); color: var(--kdt-accent-fg);
  font-size: 12px; font-weight: 600; line-height: 16px;
}
.kdt-selected { display: inline-flex; align-items: center; gap: 8px; padding-right: 8px; font-weight: 500; }
.kdt-divider { width: 1px; height: 20px; margin: 0 4px; background: var(--kdt-border); flex: none; }
.kdt-bulk-btn {
  display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 8px;
  border: 0; border-radius: 6px; background: transparent; color: var(--kdt-text);
  font: inherit; font-weight: 500; cursor: pointer; transition: background-color 150ms;
}
.kdt-bulk-btn:hover { background: var(--kdt-menu-hover); }
.kdt-bulk-btn svg { width: 16px; height: 16px; }
.kdt-bulk-btn.kdt-danger { color: var(--kdt-danger); }
.kdt-bulk-close { width: 32px; padding: 0; justify-content: center; }
.kdt-menu, .kdt-pop {
  z-index: 50; min-width: 160px; padding: 4px; border-radius: 6px;
  background: var(--kdt-bg); color: var(--kdt-text); border: 1px solid var(--kdt-border);
  box-shadow: var(--kdt-shadow);
}
.kdt-menu-item {
  display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 4px;
  cursor: pointer; outline: none; user-select: none;
}
.kdt-menu-item svg { width: 16px; height: 16px; }
.kdt-menu-item[data-highlighted] { background: var(--kdt-menu-hover); }
.kdt-menu-item.kdt-danger { color: var(--kdt-danger); }
.kdt-menu-sep { height: 1px; margin: 4px -4px; background: var(--kdt-border); }
.kdt-pop { min-width: 240px; padding: 8px; }
.kdt-pop ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.kdt-pop li { display: flex; align-items: center; gap: 10px; padding: 4px; }
.kdt-pop .kdt-avatar { width: 32px; height: 32px; font-size: 12px; box-shadow: none; }
.kdt-pop-name { font-weight: 500; }
.kdt-pop-meta { color: var(--kdt-muted); font-size: 12px; line-height: 16px; }
@media (prefers-reduced-motion: no-preference) {
  .kdt-menu[data-state="open"], .kdt-pop[data-state="open"] { animation: kdt-fade 100ms ease-out; }
}
@keyframes kdt-fade { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: none; } }
`;

const FONTS_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap";

function useKitStyles(loadFonts: boolean) {
  React.useInsertionEffect(() => {
    if (!document.getElementById("kdt-styles")) {
      const style = document.createElement("style");
      style.id = "kdt-styles";
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    if (loadFonts && !document.getElementById("kdt-fonts")) {
      const link = document.createElement("link");
      link.id = "kdt-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_HREF;
      document.head.appendChild(link);
    }
  }, [loadFonts]);
}

const run = (value: string) =>
  document.dispatchEvent(new CustomEvent("kesai:run", { bubbles: true, detail: { value } }));

/* -------------------------------------------------------------------------- */
/* Cells                                                                      */
/* -------------------------------------------------------------------------- */

function Checkbox({
  checked,
  onChange,
  label,
  target,
}: {
  checked: boolean | "mixed";
  onChange: (next: boolean) => void;
  label: string;
  /** Test hook: the state this box puts the part in when clicked. */
  target?: string;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a button with role=checkbox (as shadcn's checkbox) so it can show "mixed" and style its tick
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      data-kesai-target={target}
      className="kdt-check"
      onClick={() => onChange(checked !== true)}
    >
      {checked === "mixed" ? (
        <Minus aria-hidden="true" />
      ) : checked ? (
        <Check aria-hidden="true" />
      ) : null}
    </button>
  );
}

const PROGRESS_LABEL: Record<RecipientProgress, string> = {
  unsent: "Not sent yet",
  waiting: "Waiting",
  opened: "Opened",
  done: "Completed",
  rejected: "Rejected",
};

function RecipientStack({ recipients }: { recipients: DocumentRecipient[] }) {
  if (recipients.length === 0) return <span className="kdt-count">No recipients</span>;
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger
        className="kdt-stack"
        aria-label={`Recipients: ${recipients.map((p) => p.name).join(", ")}`}
      >
        {recipients.map((p, i) => (
          // Earlier circles sit on top of later ones.
          <span
            key={p.email}
            aria-hidden="true"
            className={`kdt-avatar kdt-p-${p.progress}`}
            style={{ zIndex: recipients.length - i }}
          >
            {p.initials}
          </span>
        ))}
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content className="kdt kdt-pop" align="start" sideOffset={6}>
          <ul>
            {recipients.map((p) => (
              <li key={p.email}>
                <span aria-hidden="true" className={`kdt-avatar kdt-p-${p.progress}`}>
                  {p.initials}
                </span>
                <span>
                  <span className="kdt-pop-name">{p.name}</span>
                  <br />
                  <span className="kdt-pop-meta">
                    {p.email} · {PROGRESS_LABEL[p.progress]}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

const STATUS: Record<DocumentStatus, { label: string; Icon: typeof File }> = {
  draft: { label: "Draft", Icon: File },
  pending: { label: "Pending", Icon: Clock },
  completed: { label: "Completed", Icon: CircleCheck },
  rejected: { label: "Rejected", Icon: CircleX },
};

function RowMenu({ doc, onPick }: { doc: DocumentRow; onPick: (a: RowAction) => void }) {
  const items: { action: RowAction; label: string; Icon: typeof File }[] = [
    { action: "edit", label: "Edit", Icon: SquarePen },
    { action: "download", label: "Download", Icon: Download },
    { action: "duplicate", label: "Duplicate", Icon: Copy },
  ];
  return (
    <DropdownMenuPrimitive.Root modal={false}>
      <DropdownMenuPrimitive.Trigger
        className="kdt-more"
        aria-label={`More actions for ${doc.title}`}
      >
        <Ellipsis aria-hidden="true" />
      </DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content className="kdt kdt-menu" align="end" sideOffset={4}>
          {items.map(({ action, label, Icon }) => (
            <DropdownMenuPrimitive.Item
              key={action}
              className="kdt-menu-item"
              onSelect={() => onPick(action)}
            >
              <Icon aria-hidden="true" />
              {label}
            </DropdownMenuPrimitive.Item>
          ))}
          <DropdownMenuPrimitive.Separator className="kdt-menu-sep" />
          <DropdownMenuPrimitive.Item
            className="kdt-menu-item kdt-danger"
            onSelect={() => onPick("delete")}
          >
            <Trash2 aria-hidden="true" />
            Delete
          </DropdownMenuPrimitive.Item>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Table                                                                      */
/* -------------------------------------------------------------------------- */

export function DocumensoDocumentsTable({
  documents = exampleDocuments,
  onAction,
  onBulk,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 20, 30, 40, 50],
  locale = "en-US",
  loadFonts = true,
  className,
}: DocumensoDocumentsTableProps) {
  useKitStyles(loadFonts);
  const [pageSize, setPageSize] = React.useState(initialPageSize);
  const [page, setPage] = React.useState(0);
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const selectId = React.useId();

  const pageCount = Math.max(1, Math.ceil(documents.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const rows = documents.slice(current * pageSize, (current + 1) * pageSize);

  // Forget selections of rows that are gone.
  React.useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(documents.map((d) => d.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [documents]);

  const format = React.useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    [locale],
  );

  const onPage = rows.filter((d) => selected.has(d.id)).length;
  const allState: boolean | "mixed" =
    onPage === 0 ? false : onPage === rows.length ? true : "mixed";

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const toggleAll = (on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const d of rows) {
        if (on) next.add(d.id);
        else next.delete(d.id);
      }
      return next;
    });

  const act = (id: string, action: RowAction) => {
    onAction?.(id, action);
    run(action);
  };
  const bulk = (action: BulkAction) => {
    onBulk?.(action, [...selected]);
    run(action);
  };

  return (
    <div className={`kdt${className ? ` ${className}` : ""}`} data-kesai-part="documents-table">
      <div className="kdt-frame">
        <table className="kdt-table">
          <thead>
            <tr>
              <th className="kdt-col-select" scope="col">
                <Checkbox checked={allState} onChange={toggleAll} label="Select all" />
              </th>
              <th className="kdt-col-created" scope="col">
                Created
              </th>
              <th className="kdt-col-title" scope="col">
                Title
              </th>
              <th className="kdt-col-sender" scope="col">
                Sender
              </th>
              <th className="kdt-col-recipient" scope="col">
                Recipient
              </th>
              <th className="kdt-col-status" scope="col">
                Status
              </th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((doc, i) => {
              const isSelected = selected.has(doc.id);
              const { label, Icon } = STATUS[doc.status];
              const main: { action: RowAction; label: string; Icon: typeof File } | null =
                doc.status === "draft"
                  ? { action: "edit", label: "Edit", Icon: SquarePen }
                  : doc.status === "completed" || doc.status === "rejected"
                    ? { action: "download", label: "Download", Icon: Download }
                    : null;
              return (
                <tr
                  key={doc.id}
                  data-kesai-item=""
                  data-kesai-target={i === 1 ? "hover" : undefined}
                  data-state={isSelected ? "selected" : undefined}
                  aria-selected={isSelected}
                >
                  <td className="kdt-col-select">
                    <Checkbox
                      checked={isSelected}
                      onChange={(on) => toggle(doc.id, on)}
                      label="Select row"
                      target={i < 2 ? "selected" : undefined}
                    />
                  </td>
                  <td className="kdt-col-created">{format.format(new Date(doc.createdAt))}</td>
                  <td className="kdt-col-title">
                    <a
                      className="kdt-title"
                      href={doc.href}
                      title={doc.title}
                      data-kesai-target={i === 0 ? "focus" : undefined}
                    >
                      {doc.title}
                    </a>
                  </td>
                  <td className="kdt-col-sender">{doc.sender}</td>
                  <td className="kdt-col-recipient">
                    <RecipientStack recipients={doc.recipients} />
                  </td>
                  <td className="kdt-col-status">
                    <span className={`kdt-status kdt-s-${doc.status}`}>
                      <Icon aria-hidden="true" />
                      {label}
                    </span>
                  </td>
                  <td>
                    <div className="kdt-actions">
                      {main && (
                        <button
                          type="button"
                          className="kdt-primary"
                          onClick={() => act(doc.id, main.action)}
                        >
                          <main.Icon aria-hidden="true" />
                          {main.label}
                        </button>
                      )}
                      <RowMenu doc={doc} onPick={(a) => act(doc.id, a)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="kdt-pager">
        <p className="kdt-count" style={{ margin: 0 }}>
          Showing {documents.length} result{documents.length === 1 ? "" : "s"}.
        </p>
        <div className="kdt-pager-right">
          <div className="kdt-rows">
            <label htmlFor={selectId}>Rows per page</label>
            <span className="kdt-select-wrap">
              <select
                id={selectId}
                className="kdt-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
              >
                {pageSizeOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </span>
          </div>
          <div className="kdt-page-line">
            <span className="kdt-page" aria-live="polite">
              Page {current + 1} of {pageCount}
            </span>
            <div className="kdt-nav">
              <button
                type="button"
                className="kdt-icon-btn kdt-edge"
                aria-label="Go to first page"
                disabled={current === 0}
                onClick={() => setPage(0)}
              >
                <ChevronsLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className="kdt-icon-btn"
                aria-label="Go to previous page"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className="kdt-icon-btn"
                aria-label="Go to next page"
                disabled={current >= pageCount - 1}
                onClick={() => setPage(current + 1)}
              >
                <ChevronRight aria-hidden="true" />
              </button>
              <button
                type="button"
                className="kdt-icon-btn kdt-edge"
                aria-label="Go to last page"
                disabled={current >= pageCount - 1}
                onClick={() => setPage(pageCount - 1)}
              >
                <ChevronsRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {selected.size > 0 && (
        <section className="kdt-bulk" aria-label="Bulk actions">
          <span className="kdt-selected">
            <span className="kdt-badge">{selected.size}</span>
            selected
          </span>
          <span className="kdt-divider" aria-hidden="true" />
          <button type="button" className="kdt-bulk-btn" onClick={() => bulk("move")}>
            <FolderInput aria-hidden="true" />
            Move
          </button>
          <button type="button" className="kdt-bulk-btn" onClick={() => bulk("download")}>
            <Download aria-hidden="true" />
            Download
          </button>
          <button type="button" className="kdt-bulk-btn" onClick={() => bulk("cancel")}>
            <CircleX aria-hidden="true" />
            Cancel
          </button>
          <button type="button" className="kdt-bulk-btn kdt-danger" onClick={() => bulk("delete")}>
            <Trash2 aria-hidden="true" />
            Delete
          </button>
          <span className="kdt-divider" aria-hidden="true" />
          <button
            type="button"
            className="kdt-bulk-btn kdt-bulk-close"
            aria-label="Clear selection"
            onClick={() => setSelected(new Set())}
          >
            <X aria-hidden="true" />
          </button>
        </section>
      )}
    </div>
  );
}

export default DocumensoDocumentsTable;
