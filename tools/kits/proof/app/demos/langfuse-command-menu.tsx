// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Langfuse command-menu kit. Made-up data.
import {
  Bell,
  Clock,
  FileJson,
  Grid2x2,
  Home,
  LayoutDashboard,
  ListTree,
  Plus,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { CommandMenu } from "@/components/langfuse-command-menu";

const COMMANDS = [
  { id: "home", label: "Home", icon: Home },
  { id: "dashboards", label: "Dashboards", icon: LayoutDashboard },
  { id: "new-dashboard", label: "New dashboard", icon: Plus },
  { id: "tracing", label: "Tracing", icon: ListTree },
  { id: "sessions", label: "Sessions", icon: Clock },
  { id: "users", label: "Users", icon: Users },
  { id: "topics", label: "Topics", icon: Grid2x2 },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "new-alert", label: "New alert", icon: Plus },
  { id: "prompts", label: "Prompts", icon: FileJson },
  { id: "new-prompt", label: "New prompt", icon: Plus },
  ...[
    "concierge-answer",
    "day-trip-planner",
    "feedback-summary",
    "intent-router",
    "policy-check",
  ].map((label) => ({ id: label, label, icon: FileJson, group: "Prompts" })),
];

export default function LangfuseCommandMenuDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  const [ran, setRan] = useState("");
  return (
    <div className="langfuse-ui fixed inset-0 bg-lf-background p-3">
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        heading="Go to"
        commands={COMMANDS}
        onRun={setRan}
      />
      <p role="status" className="sr-only">
        {ran}
      </p>
    </div>
  );
}
