import {
  IconBrandLinkedin,
  IconBuildingSkyscraper,
  IconCalendar,
  IconCalendarClock,
  IconCalendarMinus,
  IconCreativeCommonsSa,
  IconFilter,
  IconLink,
  IconMap,
  IconMoneybag,
  IconNumber123,
  IconSearch,
  IconUserCircle,
} from "@tabler/icons-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// The filter menu's example content: a Companies object's fields, split into the ones the view
// shows and the ones it hides, and the two actions at the foot. Pass your own to <FilterMenu />.

import type { ComponentType } from "react";

/** An icon component: Tabler's, Lucide's, or any that takes size, stroke and className. */
export type FilterMenuIcon = ComponentType<{
  size?: number | string;
  stroke?: number | string;
  className?: string;
  "aria-hidden"?: boolean;
}>;

/** One row: a field to filter by, or a footer action. */
export interface FilterMenuField {
  /** Stable id: it is the `kesai:run` value and the row's DOM id suffix. */
  id: string;
  label: string;
  icon?: FilterMenuIcon;
  /** Listed under "Hidden fields" instead of "Visible fields". */
  hidden?: boolean;
}

export const defaultFilterFields: FilterMenuField[] = [
  { id: "name", label: "Name", icon: IconBuildingSkyscraper },
  { id: "domainName", label: "Domain Name", icon: IconLink },
  { id: "createdBy", label: "Created by", icon: IconCreativeCommonsSa },
  { id: "accountOwner", label: "Account Owner", icon: IconUserCircle },
  { id: "createdAt", label: "Creation date", icon: IconCalendar },
  { id: "linkedin", label: "Linkedin", icon: IconBrandLinkedin },
  { id: "address", label: "Address", icon: IconMap },
  { id: "annualRevenue", label: "Annual Revenue", icon: IconMoneybag, hidden: true },
  { id: "deletedAt", label: "Deleted at", icon: IconCalendarMinus, hidden: true },
  { id: "id", label: "ID", icon: IconNumber123, hidden: true },
  { id: "updatedAt", label: "Last update", icon: IconCalendarClock, hidden: true },
  { id: "updatedBy", label: "Updated by", icon: IconUserCircle, hidden: true },
];

/** The footer actions. `search-any` repeats the query after a middle dot. */
export const SEARCH_ANY_ID = "search-any-field";
export const ADVANCED_ID = "advanced-filter";

export const defaultFilterActions: FilterMenuField[] = [
  { id: SEARCH_ANY_ID, label: "Search any field", icon: IconSearch },
  { id: ADVANCED_ID, label: "Advanced filter", icon: IconFilter },
];

export interface FilterMenuSection {
  key: "visible" | "hidden";
  title: string;
  rows: FilterMenuField[];
}

/** The sections that still have rows for `query` (case-insensitive, anywhere in the label). */
export function filterSections(fields: FilterMenuField[], query: string): FilterMenuSection[] {
  const q = query.trim().toLowerCase();
  const match = (f: FilterMenuField) => !q || f.label.toLowerCase().includes(q);
  const sections: FilterMenuSection[] = [
    { key: "visible", title: "Visible fields", rows: fields.filter((f) => !f.hidden && match(f)) },
    { key: "hidden", title: "Hidden fields", rows: fields.filter((f) => f.hidden && match(f)) },
  ];
  return sections.filter((s) => s.rows.length > 0);
}
