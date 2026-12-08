// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Appsmith query list kit, on made-up data.
import { QueryList } from "@/components/appsmith-query-list";

const GROUPS = [
  { datasource: "bindery_db", queries: ["DeleteQuery", "InsertQuery", "OrdersByStatus", "RevenueByRegion", "SelectQuery", "UpdateQuery"] },
];

export default function Demo() {
  return (
    <div className="appsmith-ui fixed inset-0 bg-white">
      <div className="pt-[120px] pl-[58px] max-md:pl-2">
        <QueryList groups={GROUPS} defaultSelected="SelectQuery" />
      </div>
    </div>
  );
}
