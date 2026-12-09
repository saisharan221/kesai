// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Novu run feed kit, on made-up data.
import { useState } from "react";
import { ActivityRuns, type Run } from "@/components/novu-activity-runs";

const RUNS: Run[] = [
  {
    id: "txn_6b171c81ajukquttm67d",
    workflow: "Proof of delivery signed",
    subscriber: "Noor Ellingsworth",
    status: "completed",
    time: "2 hours ago",
    steps: [{ type: "in_app", state: "done" }],
  },
  {
    id: "txn_6b171c804oinmydak43f",
    workflow: "Welcome new carrier",
    subscriber: "Caspian Thorne",
    status: "pending",
    time: "2 hours ago",
    steps: [
      { type: "in_app", state: "done" },
      { type: "delay", state: "active" },
      { type: "email", state: "idle" },
    ],
  },
  {
    id: "txn_6b171c7f6x1ug18gf19h",
    workflow: "Dock appointment reminder",
    subscriber: "Rasmus Quillan",
    status: "failed",
    time: "2 hours ago",
    steps: [
      { type: "push", state: "idle" },
      { type: "sms", state: "failed" },
    ],
  },
  {
    id: "txn_6b171c7es2pfo7o3ejed",
    workflow: "Weekly route summary",
    subscriber: "Hedda Vollmer",
    status: "pending",
    time: "2 hours ago",
    steps: [
      { type: "digest", state: "active" },
      { type: "email", state: "idle" },
    ],
  },
  {
    id: "txn_6b171c7eks6gsjz20kx9",
    workflow: "New driver comment",
    subscriber: "Lucien Barrowby",
    status: "merged",
    time: "2 hours ago",
    steps: [
      { type: "digest", state: "idle" },
      { type: "in_app", state: "idle" },
    ],
  },
  {
    id: "txn_6b171c7dgndeokdjwwj1",
    workflow: "New driver comment",
    subscriber: "Lucien Barrowby",
    status: "merged",
    time: "2 hours ago",
    steps: [
      { type: "digest", state: "idle" },
      { type: "in_app", state: "idle" },
    ],
  },
  {
    id: "txn_6b171c7c9y6ta81b4kr5",
    workflow: "New driver comment",
    subscriber: "Lucien Barrowby",
    status: "completed",
    time: "2 hours ago",
    steps: [
      { type: "digest", state: "done" },
      { type: "in_app", state: "done" },
    ],
  },
  {
    id: "txn_6b171c7c1glvdzl4p8n0",
    workflow: "Shipment delayed",
    subscriber: "Priyanka Hollis",
    status: "pending",
    time: "2 hours ago",
    steps: [
      { type: "in_app", state: "done" },
      { type: "delay", state: "active" },
      { type: "email", state: "idle" },
      { type: "sms", state: "idle" },
    ],
  },
  {
    id: "txn_6b171c7bqwtqepowdomh",
    workflow: "Shipment delayed",
    subscriber: "Kwabena Ostrander",
    status: "pending",
    time: "2 hours ago",
    steps: [
      { type: "in_app", state: "done" },
      { type: "delay", state: "active" },
      { type: "email", state: "idle" },
      { type: "sms", state: "idle" },
    ],
  },
  {
    id: "txn_6b171c7aqhmx7knmpj3w",
    workflow: "Invoice ready",
    subscriber: "Yara Penrose",
    status: "failed",
    time: "2 hours ago",
    steps: [
      { type: "email", state: "failed" },
      { type: "in_app", state: "done" },
    ],
  },
];

export default function Demo() {
  const [selected, setSelected] = useState<string>();
  return (
    <div className="novu-ui fixed inset-0 overflow-auto bg-white">
      <div className="absolute top-[149px] left-[10px] h-[587px] w-[181px] md:left-[285px] md:h-[730px] md:w-[569px] max-md:top-[257px] max-md:in-data-kesai-embed:w-[calc(100%-20px)]">
        <ActivityRuns runs={RUNS} selected={selected} onSelect={(r) => setSelected(r.id)} />
      </div>
    </div>
  );
}
