import {
  FileText,
  Languages,
  LayoutTemplate,
  Lock,
  type LucideIcon,
  Settings,
  SunMoon,
  User,
} from "lucide-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// The command menu's fictional demo content: pages to go to (shown before you type) and the
// documents and templates a search matches. Replace it with your own through `groups`.

export interface CommandMenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** A short shortcut hint shown at the right, e.g. "ND". */
  hint?: string;
  /** Extra words the search matches besides the label. */
  keywords?: string[];
}

export interface CommandMenuGroup {
  id: string;
  /** The heading (shown upper-case). Groups with the same `scope` share one heading while searching. */
  label: string;
  /** The chip this group is counted under ("Settings", "Documents", …). */
  scope: string;
  items: CommandMenuItem[];
  /** Before you type, give this group its own chip next to All. */
  chip?: boolean;
  /** Only shown once there is text in the field (search results, not pages). */
  searchOnly?: boolean;
}

const doc = (id: string, label: string): CommandMenuItem => ({ id, label, icon: FileText });
const tpl = (id: string, label: string): CommandMenuItem => ({ id, label, icon: LayoutTemplate });

export const defaultCommandGroups: CommandMenuGroup[] = [
  {
    id: "documents",
    label: "Documents",
    scope: "Documents",
    items: [
      { id: "documents-all", label: "All documents", icon: FileText, hint: "ND" },
      doc("documents-draft", "Draft documents"),
      doc("documents-completed", "Completed documents"),
      doc("documents-pending", "Pending documents"),
      doc("documents-inbox", "Inbox documents"),
    ],
  },
  {
    id: "templates",
    label: "Templates",
    scope: "Templates",
    items: [{ id: "templates-all", label: "All templates", icon: LayoutTemplate, hint: "NT" }],
  },
  {
    id: "settings",
    label: "Settings",
    scope: "Settings",
    chip: true,
    items: [
      { id: "settings", label: "Settings", icon: Settings, hint: "NS" },
      { id: "settings-profile", label: "Profile", icon: User },
      { id: "settings-password", label: "Password", icon: Lock },
      { id: "settings-language", label: "Change language", icon: Languages },
      { id: "settings-theme", label: "Change theme", icon: SunMoon },
    ],
  },
  {
    id: "document-results",
    label: "Documents",
    scope: "Documents",
    searchOnly: true,
    items: [
      doc("doc-venue-hire", "Venue hire agreement – Saltmarsh Hall"),
      doc("doc-photo-licence", "Photography licence – Spring catalogue"),
      doc("doc-freelance", "Freelance services contract – R. Achterberg"),
      doc("doc-workshop", "Workshop booking terms"),
      doc("doc-studio-lease", "Studio lease renewal 2027"),
      doc("doc-nda-copperleaf", "Mutual NDA – Copperleaf Labs"),
    ],
  },
  {
    id: "template-results",
    label: "Templates",
    scope: "Templates",
    searchOnly: true,
    items: [
      tpl("tpl-venue-hire", "Venue hire agreement (template)"),
      tpl("tpl-model-release", "Model release form"),
      tpl("tpl-freelance-onboarding", "Freelance onboarding pack"),
    ],
  },
];
