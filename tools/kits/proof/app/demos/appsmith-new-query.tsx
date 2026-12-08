// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Appsmith datasource picker kit, on made-up data.
import "./appsmith-font";
import { NewQueryList } from "@/components/appsmith-new-query";

const GROUPS = [
  {
    title: "Datasources",
    rows: [
      { label: "bindery_db", icon: "database" as const },
      { label: "New datasource", icon: "add" as const },
    ],
  },
  {
    title: "Quick actions",
    rows: [
      { label: "REST API", icon: "rest" as const },
      { label: "GraphQL API", icon: "graphql" as const },
      { label: "New cURL import", icon: "curl" as const },
    ],
  },
];

export default function Demo() {
  return (
    <div className="appsmith-ui fixed inset-0 bg-white">
      {/* The bottom edge of the search field above the list, part of the captured frame. */}
      <div
        aria-hidden
        className="absolute top-[132px] left-[584px] h-[21px] w-[576px] rounded border border-[#8fb3f5] max-md:hidden"
      />
      <div className="pt-[165px] max-md:px-3 md:pl-[584px]">
        <NewQueryList groups={GROUPS} />
      </div>
    </div>
  );
}
