// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Appsmith widget tree kit, on made-up data.
import "./appsmith-font";
import { type WidgetNode, WidgetTree } from "@/components/appsmith-widget-tree";

const NODES: WidgetNode[] = [
  {
    id: "box",
    name: "Container1",
    type: "container",
    children: [
      { id: "table", name: "data_table", type: "table" },
      { id: "title", name: "Text16", type: "text" },
      { id: "refresh", name: "refresh_btn", type: "button" },
      { id: "add", name: "add_btn", type: "button" },
    ],
  },
  { id: "delete", name: "Delete_Modal", type: "modal", children: [] },
  { id: "insert", name: "Insert_Modal", type: "modal", children: [] },
  { id: "form", name: "update_form", type: "form" },
  { id: "revenue", name: "Revenue_chart", type: "chart" },
  { id: "status", name: "Status_chart", type: "chart" },
];

export default function Demo() {
  return (
    <div className="appsmith-ui fixed inset-0 bg-white">
      <div className="pt-[120px] pl-[50px] max-md:pl-2">
        <WidgetTree nodes={NODES} defaultExpanded={["box"]} defaultSelected="table" />
      </div>
    </div>
  );
}
