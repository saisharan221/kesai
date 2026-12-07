// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Novu subscribers table kit, on made-up data.
import { type Subscriber, SubscribersTable } from "@/components/novu-subscribers-table";

const PEOPLE: Subscriber[] = [
  {
    id: "6b171c777e08b18466cc395e",
    name: "ines varga",
    email: "ines.varga@larkspur.example",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "6b171c777e08b18466cc395a",
    name: "ines varga",
    email: "ines.varga@larkspur.example",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3h7",
    name: "Caspian Thorne",
    email: "caspian.thorne@example.com",
    phone: "+15550100011",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3g6",
    name: "Yara Penrose",
    email: "yara.penrose@example.com",
    phone: "+15550100010",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3f5",
    name: "Bastian Moravec",
    email: "bastian.moravec@example.com",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3e4",
    name: "Noor Ellingsworth",
    email: "noor.ellingsworth@example.com",
    phone: "+15550100008",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3d3",
    name: "Rasmus Quillan",
    email: "rasmus.quillan@example.com",
    phone: "+15550100007",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3c2",
    name: "Hedda Vollmer",
    email: "hedda.vollmer@example.com",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3b1",
    name: "Lucien Barrowby",
    email: "lucien.barrowby@example.com",
    phone: "+15550100005",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
  {
    id: "usr_3a0",
    name: "Priyanka Hollis",
    email: "priyanka.hollis@example.com",
    phone: "+15550100004",
    createdAt: "25 minutes ago",
    updatedAt: "25 minutes ago",
  },
];

export default function Demo() {
  return (
    <div className="novu-ui fixed inset-0 overflow-auto bg-white">
      <div className="pt-[104px] pr-2 pl-2 md:pl-[283px]">
        <SubscribersTable subscribers={PEOPLE} total={14} />
      </div>
    </div>
  );
}
