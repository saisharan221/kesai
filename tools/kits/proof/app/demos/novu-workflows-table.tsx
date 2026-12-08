// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Novu workflows table kit, on made-up data.
import { type Workflow, WorkflowsTable } from "@/components/novu-workflows-table";

const WORKFLOWS: Workflow[] = [
  {
    id: "shipment-delayed",
    name: "Shipment delayed",
    steps: ["in_app", "delay", "email", "sms"],
    tags: ["shipping", "urgent"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
  {
    id: "invoice-ready",
    name: "Invoice ready",
    steps: ["email", "in_app"],
    tags: ["billing"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
  {
    id: "driver-comment",
    name: "New driver comment",
    steps: ["digest", "in_app"],
    tags: ["shipping"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
  {
    id: "weekly-summary",
    name: "Weekly route summary",
    steps: ["digest", "email"],
    tags: ["reports"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
  {
    id: "dock-appointment",
    name: "Dock appointment reminder",
    steps: ["push", "sms"],
    tags: ["warehouse"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
  {
    id: "welcome-carrier",
    name: "Welcome new carrier",
    steps: ["in_app", "delay", "email"],
    tags: ["onboarding"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
  {
    id: "proof-of-delivery",
    name: "Proof of delivery signed",
    steps: ["in_app"],
    tags: ["shipping"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
  {
    id: "password-reset",
    name: "Password reset",
    steps: ["email"],
    tags: ["security"],
    active: true,
    lastTriggered: "1 minute ago",
    lastUpdated: "1 minute ago",
  },
];

export default function Demo() {
  return (
    <div className="novu-ui fixed inset-0 overflow-auto bg-white">
      <div className="pt-[104px] pr-2 pl-2 md:pr-2 md:pl-[283px]">
        <WorkflowsTable workflows={WORKFLOWS} />
      </div>
    </div>
  );
}
