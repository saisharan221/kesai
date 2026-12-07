import {
  IconBrandLinkedin,
  IconBuildingSkyscraper,
  IconCalendar,
  IconCreativeCommonsSa,
  IconLink,
  IconMap,
  IconUserCircle,
} from "@tabler/icons-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// Columns, rows and avatar colours for the record table. Everything here is example content:
// fictional companies on reserved `.example` domains. Pass your own `columns` and `rows`.

import type { ComponentType } from "react";

export type RecordTableIcon = ComponentType<{
  size?: number | string;
  stroke?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

/**
 * How a column's cells render:
 * - `record`: the record's name as a chip link with a letter avatar
 * - `link`: a rounded pill linking to `https://<value>`
 * - `actor`: who created the record, with an "API" glyph
 * - `text`: plain text (dates come pre-formatted, e.g. "about 9 hours ago")
 */
export type RecordFieldType = "record" | "link" | "actor" | "text";

/** A footer aggregate: "Count all 12", "Empty of Linkedin 100%", "Not empty of Address 12". */
export type RecordAggregate = "count" | "percentEmpty" | "countNotEmpty";

export interface RecordTableColumn {
  /** The row field this column shows. */
  key: string;
  label: string;
  icon: RecordTableIcon;
  type: RecordFieldType;
  /** Width in px, including the 1px right border. */
  width: number;
  /** Width on a phone (≤ 767px), if different. */
  phoneWidth?: number;
  /** Clicking an editable cell shows a pencil; the record column shows an "open" arrow. */
  editable?: boolean;
  aggregate?: RecordAggregate;
}

export interface RecordTableRow {
  id: string;
  [field: string]: string | undefined;
}

export const defaultRecordTableColumns: RecordTableColumn[] = [
  {
    key: "name",
    label: "Name",
    icon: IconBuildingSkyscraper,
    type: "record",
    width: 180,
    phoneWidth: 235,
  },
  {
    key: "domain",
    label: "Domain Name",
    icon: IconLink,
    type: "link",
    width: 104,
    phoneWidth: 111,
    editable: true,
    aggregate: "count",
  },
  {
    key: "createdBy",
    label: "Created by",
    icon: IconCreativeCommonsSa,
    type: "actor",
    width: 150,
  },
  {
    key: "accountOwner",
    label: "Account Owner",
    icon: IconUserCircle,
    type: "text",
    width: 150,
    editable: true,
  },
  { key: "createdAt", label: "Creation date", icon: IconCalendar, type: "text", width: 150 },
  {
    key: "linkedin",
    label: "Linkedin",
    icon: IconBrandLinkedin,
    type: "link",
    width: 170,
    editable: true,
    aggregate: "percentEmpty",
  },
  {
    key: "address",
    label: "Address",
    icon: IconMap,
    type: "text",
    width: 170,
    editable: true,
    aggregate: "countNotEmpty",
  },
];

const company = (name: string, domain: string, address: string): RecordTableRow => ({
  id: domain.replace(/\.example$/, ""),
  name,
  domain,
  createdBy: "Kesai seed",
  createdAt: "about 9 hours ago",
  address,
});

export const defaultRecordTableRows: RecordTableRow[] = [
  company("Lumen Harbor Bank", "lumen-harbor.example", "Luxembourg"),
  company("Aurora Kiln Ceramics", "aurora-kiln.example", "Aarhus"),
  company("Pinecrest Learning", "pinecrest-learning.example", "Ghent"),
  company("Saffron Lane Retail", "saffron-lane.example", "Milan"),
  company("Ironbark Security", "ironbark-sec.example", "Tallinn"),
  company("Tidewater Studio", "tidewater-studio.example", "Galway"),
  company("Quartzline Energy", "quartzline.example", "Porto"),
  company("Marigold Health", "marigold-health.example", "Leeds"),
  company("Halcyon Freight", "halcyon-freight.example", "Hamburg"),
  company("Copperleaf Foods", "copperleaf-foods.example", "Lyon"),
  company("Bluefjord Analytics", "bluefjord.example", "Bergen"),
  company("Northwind Robotics", "northwind-robotics.example", "Rotterdam"),
];

/** Pastel avatar colours: [light bg, light fg, dark bg, dark fg]. */
const p3 = (r: number, g: number, b: number) => `color(display-p3 ${r} ${g} ${b})`;
const AVATAR_PALETTE: [string, string, string, string][] = [
  [
    p3(0.914, 0.904, 0.865),
    p3(0.227, 0.209, 0.173),
    p3(0.177, 0.17, 0.152),
    p3(0.906, 0.887, 0.855),
  ],
  [
    p3(0.821, 0.941, 0.959),
    p3(0.108, 0.232, 0.277),
    p3(0.063, 0.216, 0.277),
    p3(0.757, 0.919, 0.962),
  ],
  [
    p3(0.819, 0.951, 0.916),
    p3(0.136, 0.259, 0.236),
    p3(0.068, 0.224, 0.22),
    p3(0.807, 0.955, 0.887),
  ],
  [
    p3(0.963, 0.867, 0.932),
    p3(0.363, 0.101, 0.279),
    p3(0.271, 0.095, 0.231),
    p3(0.964, 0.826, 0.912),
  ],
  [p3(0.945, 0.945, 0.945), p3(0.2, 0.2, 0.2), p3(0.114, 0.114, 0.114), p3(0.922, 0.922, 0.922)],
  [
    p3(0.842, 0.937, 0.977),
    p3(0.145, 0.241, 0.329),
    p3(0.106, 0.207, 0.323),
    p3(0.799, 0.947, 0.993),
  ],
  [p3(0.992, 0.953, 0.627), p3(0.271, 0.233, 0.137), p3(0.209, 0.169, 0), p3(0.959, 0.934, 0.731)],
  [
    p3(0.937, 0.888, 0.981),
    p3(0.234, 0.132, 0.363),
    p3(0.224, 0.137, 0.297),
    p3(0.913, 0.854, 0.971),
  ],
];
/** The letters seen in the reference; any other letter picks a colour from its code. */
const AVATAR_BY_LETTER: Record<string, number> = {
  L: 0,
  M: 0,
  A: 1,
  T: 1,
  P: 2,
  S: 3,
  N: 3,
  I: 4,
  B: 4,
  Q: 5,
  H: 6,
  C: 7,
};

/** CSS variables for a record's letter avatar, in both themes. */
export function avatarVars(name: string): Record<string, string> {
  const letter = (name.trim()[0] ?? "?").toUpperCase();
  const i = AVATAR_BY_LETTER[letter] ?? letter.charCodeAt(0) % AVATAR_PALETTE.length;
  const [bg, fg, dbg, dfg] = AVATAR_PALETTE[i] ?? AVATAR_PALETTE[4];
  return {
    "--krt-avatar-bg": bg,
    "--krt-avatar-fg": fg,
    "--krt-avatar-bg-dark": dbg,
    "--krt-avatar-fg-dark": dfg,
  };
}

/** The footer text for a column's aggregate: [label, value]. */
export function aggregateOf(
  column: RecordTableColumn,
  rows: RecordTableRow[],
): [string, string] | null {
  const filled = rows.filter((r) => (r[column.key] ?? "").trim() !== "").length;
  switch (column.aggregate) {
    case "count":
      return ["Count all", String(rows.length)];
    case "percentEmpty":
      return [
        `Empty of ${column.label}`,
        `${rows.length ? Math.round(((rows.length - filled) / rows.length) * 100) : 0}%`,
      ];
    case "countNotEmpty":
      return [`Not empty of ${column.label}`, String(filled)];
    default:
      return null;
  }
}
