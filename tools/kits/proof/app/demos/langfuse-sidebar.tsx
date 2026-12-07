// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Langfuse sidebar kit. Made-up data.
import {
  Bell,
  ClipboardPen,
  Clock,
  Database,
  FileJson,
  FlaskConical,
  FolderCode,
  Grid2x2,
  Home,
  LayoutDashboard,
  Lightbulb,
  ListTree,
  Network,
  SquarePercent,
  Terminal,
  Users,
} from "lucide-react";
import { useState } from "react";
import { type NavGroup, Sidebar } from "@/components/langfuse-sidebar";

const item = (label: string, icon: NavGroup["items"][number]["icon"], extra = {}) => ({
  id: label.toLowerCase().replaceAll(" ", "-"),
  label,
  icon,
  ...extra,
});
const GROUPS: NavGroup[] = [
  { items: [item("Home", Home), item("Dashboards", LayoutDashboard)] },
  {
    label: "Observability",
    items: [
      item("Tracing", ListTree),
      item("Sessions", Clock),
      item("Users", Users),
      item("Topics", Grid2x2, { badge: "BETA" }),
      item("Alerts", Bell),
    ],
  },
  { label: "Context management", items: [item("Skills", FolderCode), item("Prompts", FileJson)] },
  {
    label: "Evaluation",
    items: [
      item("Playground", Terminal),
      item("Scores", SquarePercent),
      item("Evaluators", Lightbulb),
      item("Human annotation", ClipboardPen),
      item("Datasets", Database),
      item("Experiments", FlaskConical),
    ],
  },
  { label: "Infrastructure", items: [item("AI Gateway", Network, { external: true })] },
];

export default function LangfuseSidebarDemo() {
  const [current, setCurrent] = useState("tracing");
  return (
    <div className="langfuse-ui fixed inset-0 bg-lf-background">
      <Sidebar
        organisation="Harbourlight Labs"
        groups={GROUPS}
        current={current}
        onNavigate={setCurrent}
        user={{ name: "Ines Marlowe", initials: "IM", detail: "v4.94.0 OSS" }}
        note={{ title: "Star Langfuse", body: "See the latest releases" }}
      />
    </div>
  );
}
