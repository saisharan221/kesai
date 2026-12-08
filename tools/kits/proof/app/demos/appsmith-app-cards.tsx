// SPDX-License-Identifier: Apache-2.0
// From Appsmith v2.7.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Appsmith app cards kit, on made-up data.
import "./appsmith-font";
import { AppCards } from "@/components/appsmith-app-cards";

const APPS = [
  {
    id: "order",
    name: "Order desk",
    color: "#d9e7ff",
    edited: "Mara edited 1 min ago",
    icon: true,
  },
  { id: "stock", name: "Stock intake", color: "#e8f7e1", edited: "Mara edited 10 mins ago" },
  {
    id: "wholesale",
    name: "Wholesale accounts",
    color: "#ffefdb",
    edited: "Mara edited 10 mins ago",
  },
];

export default function Demo() {
  return (
    <div className="appsmith-ui fixed inset-0 overflow-auto bg-white">
      <div className="pt-12 max-md:pt-[108px] md:w-[1184px]">
        <AppCards workspace="Quillmark Bindery" initial="M" apps={APPS} />
      </div>
    </div>
  );
}
