// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Appsmith query result pane kit, on made-up data.
import "./appsmith-font";
import { QueryTabs } from "@/components/appsmith-query-tabs";

const COLUMNS = ["id", "name", "contact", "email", "region", "plan", "status", "joined"];
const PEOPLE = [
  ["Hollowfen Press", "Ada Pellin"],
  ["Marrow & Vale", "Bram Osei"],
  ["Tinrow Studio", "Cleo Marsh"],
  ["Sable Court Books", "Dario Venn"],
  ["Pellick Paper Co", "Edie Halloran"],
  ["Oriel Bindery", "Femi Adair"],
  ["Fenwick Folios", "Greta Soll"],
  ["Brackenmill", "Hugo Brandt"],
  ["Juniper Quire", "Ines Calder"],
  ["Copperleaf Editions", "Jonah Reyes"],
  ["Wrenfield Archive", "Kaia Lindqvist"],
  ["Dunmore Letterpress", "Lio Marchetti"],
  ["Salt Lane Zines", "Mara Quill"],
  ["Heddle House", "Nico Farrow"],
  ["Aster Row Print", "Oona Teague"],
  ["Millrace Journals", "Pavel Hurst"],
  ["Ninebark Atelier", "Quinn Abara"],
];
const REGION = ["South", "East", "West", "North"];
const PLAN = ["Studio", "Press", "Starter"];
const STATUS = ["Active", "Trial", "Paused", "Active"];
const ROWS = PEOPLE.map(([name = "", contact = ""], i) => [
  String(i + 1),
  name,
  contact,
  `${contact.split(" ")[0]?.toLowerCase()}@example.com`,
  REGION[i % 4] ?? "",
  PLAN[i % 3] ?? "",
  STATUS[i % 4] ?? "",
  new Date(Date.UTC(2026, 0, 23 + i * 11)).toISOString().slice(0, 10),
]);

export default function Demo() {
  return (
    <div className="appsmith-ui fixed inset-0 bg-white">
      <div className="pt-[548px] max-md:pt-6 md:pl-[305px]">
        <QueryTabs query="SelectQuery" columns={COLUMNS} rows={ROWS} />
      </div>
    </div>
  );
}
