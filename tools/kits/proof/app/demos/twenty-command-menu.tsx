// Demo for the Twenty command-menu kit, written by the clean-room builder (no Twenty code):
// a Companies-like page with fictional rows and the menu docked on the right.

import {
  ArrowUpRight,
  AtSign,
  Blocks,
  Bot,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  Columns2,
  Command as CommandIcon,
  Copy,
  FileInput,
  FileOutput,
  History,
  House,
  LayoutDashboard,
  Link2,
  List,
  Mail,
  MessageCircle,
  MessageCirclePlus,
  MessagesSquare,
  Moon,
  NotebookText,
  PanelLeft,
  Pencil,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  SquareCheck,
  StickyNote,
  Sun,
  Table2,
  Target,
  Terminal,
  User,
  UserRoundPlus,
  Workflow,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  CommandMenu,
  type CommandMenuGroup,
  type CommandMenuItem,
  type CommandMenuPrompt,
  CommandMenuTrigger,
} from "@/components/twenty-command-menu";

const COMPANIES = [
  {
    name: "Lumen Harbor Bank",
    domain: "lumen-harbor.example",
    tint: "bg-stone-100 text-stone-600",
  },
  { name: "Aurora Kiln Ceramics", domain: "aurora-kiln.example", tint: "bg-sky-100 text-sky-700" },
  {
    name: "Pinecrest Learning",
    domain: "pinecrest-learning.example",
    tint: "bg-green-100 text-green-700",
  },
  {
    name: "Saffron Lane Retail",
    domain: "saffron-lane.example",
    tint: "bg-pink-100 text-pink-700",
  },
  {
    name: "Ironbark Security",
    domain: "ironbark-security.example",
    tint: "bg-neutral-100 text-neutral-600",
  },
  {
    name: "Tidewater Studio",
    domain: "tidewater-studio.example",
    tint: "bg-cyan-100 text-cyan-700",
  },
  { name: "Quartzline Energy", domain: "quartzline.example", tint: "bg-blue-100 text-blue-700" },
  {
    name: "Marigold Health",
    domain: "marigold-health.example",
    tint: "bg-stone-100 text-stone-600",
  },
  {
    name: "Halcyon Freight",
    domain: "halcyon-freight.example",
    tint: "bg-yellow-100 text-yellow-700",
  },
  { name: "Copperleaf Foods", domain: "copperleaf.example", tint: "bg-purple-100 text-purple-700" },
  { name: "Bluefjord Analytics", domain: "bluefjord.example", tint: "bg-slate-100 text-slate-600" },
  {
    name: "Northwind Robotics",
    domain: "northwind-robotics.example",
    tint: "bg-fuchsia-100 text-fuchsia-700",
  },
];

const NAV = [
  { label: "Companies", icon: Building2, color: "text-indigo-600", active: true },
  { label: "People", icon: User, color: "text-blue-500" },
  { label: "Opportunities", icon: Target, color: "text-red-500" },
  { label: "Tasks", icon: SquareCheck, color: "text-teal-600" },
  { label: "Notes", icon: NotebookText, color: "text-teal-600" },
  { label: "Dashboards", icon: LayoutDashboard, color: "text-neutral-500" },
  { label: "Automations", icon: Settings, color: "text-orange-500", more: true },
  { label: "Campaigns", icon: Send, color: "text-violet-500", more: true },
];

function WorkspaceAvatar() {
  return (
    <span className="flex size-4 items-center justify-center rounded-[4px] bg-red-100 text-[10px] font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
      N
    </span>
  );
}

function setTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
}

export default function TwentyCommandMenuDemo() {
  // Proof-app params: ?closed starts closed; ?theme=dark|light, else the system preference.
  const [open, setOpen] = useState(() => !new URLSearchParams(location.search).has("closed"));
  const [dark, setDark] = useState(() => {
    const theme = new URLSearchParams(location.search).get("theme");
    return theme ? theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [lastRun, setLastRun] = useState<string | null>(null);

  useEffect(() => setTheme(dark), [dark]);

  const log = useCallback((what: string) => () => console.log("[command-menu] run", what), []);

  const groups = useMemo<CommandMenuGroup[]>(
    () => [
      { key: "view", title: "View", context: "All Companies", icon: Table2 },
      {
        key: "object",
        title: "Object",
        context: "Companies",
        icon: <Building2 className="size-4 text-indigo-600" strokeWidth={1.6} />,
      },
      { key: "workspace", title: "Workspace", icon: <WorkspaceAvatar /> },
      { key: "goto", title: "Go to", icon: ArrowUpRight, collapsible: true },
      { key: "create", title: "Create record", icon: Plus, collapsible: true },
      { key: "developer", title: "Developer", icon: CommandIcon },
      { key: "ask-ai", title: "Ask AI", icon: Sparkles },
      { key: "search", title: "Search", icon: Search },
    ],
    [],
  );

  const items = useMemo<CommandMenuItem[]>(
    () => [
      {
        key: "export-view",
        group: "view",
        title: "Export View",
        icon: FileOutput,
        run: log("export-view"),
      },
      {
        key: "see-deleted",
        group: "view",
        title: "See deleted Companies",
        icon: History,
        run: log("see-deleted"),
      },

      {
        key: "create-company",
        group: "object",
        title: "Create Company",
        icon: Plus,
        run: log("create-company"),
      },
      {
        key: "import-companies",
        group: "object",
        title: "Import Companies",
        icon: FileInput,
        run: log("import"),
      },
      {
        key: "create-view",
        group: "object",
        title: "Create View",
        icon: Columns2,
        run: log("create-view"),
      },
      {
        key: "edit-layout",
        group: "object",
        title: "Edit Layout",
        icon: Pencil,
        run: log("edit-layout"),
      },

      {
        key: "compose-email",
        group: "workspace",
        title: "Compose Email",
        icon: Mail,
        run: log("compose-email"),
      },
      {
        key: "compose-campaign",
        group: "workspace",
        title: "Compose Campaign",
        icon: Send,
        run: log("compose-campaign"),
      },
      {
        key: "quick-lead",
        group: "workspace",
        title: "Quick Lead",
        icon: UserRoundPlus,
        run: log("quick-lead"),
      },
      {
        key: "collapse-sidebar",
        group: "workspace",
        title: "Collapse sidebar",
        icon: PanelLeft,
        run: log("collapse-sidebar"),
      },
      {
        key: "copy-link",
        group: "workspace",
        title: "Copy link to page",
        icon: Copy,
        run: log("copy-link"),
      },
      {
        key: "theme-dark",
        group: "workspace",
        title: "Change theme to dark",
        icon: Moon,
        run: () => setDark(true),
      },
      {
        key: "theme-light",
        group: "workspace",
        title: "Change theme to light",
        icon: Sun,
        run: () => setDark(false),
      },

      {
        key: "go-workflows",
        group: "goto",
        title: "Go to Workflows",
        icon: Workflow,
        keys: ["G", "W"],
        run: log("go-workflows"),
      },
      {
        key: "go-agents",
        group: "goto",
        title: "Go to Agents",
        icon: Bot,
        keys: ["G", "A"],
        run: log("go-agents"),
      },
      {
        key: "go-settings",
        group: "goto",
        title: "Go to Settings",
        icon: Settings,
        keys: ["G", "S"],
        run: log("go-settings"),
      },
      {
        key: "go-companies",
        group: "goto",
        title: "Go to Companies",
        icon: Building2,
        keys: ["G", "C"],
        run: log("go-companies"),
      },
      {
        key: "go-people",
        group: "goto",
        title: "Go to People",
        icon: User,
        keys: ["G", "P"],
        run: log("go-people"),
      },
      {
        key: "go-opportunities",
        group: "goto",
        title: "Go to Opportunities",
        icon: Target,
        keys: ["G", "O"],
        run: log("go-opps"),
      },
      {
        key: "go-experience",
        group: "goto",
        title: "Go to Experience",
        detail: "Settings",
        icon: CircleUserRound,
        run: log("go-experience"),
      },
      {
        key: "go-apps",
        group: "goto",
        title: "Go to Apps preferences",
        detail: "Settings",
        icon: Blocks,
        run: log("go-apps"),
      },
      {
        key: "go-general",
        group: "goto",
        title: "Go to General",
        detail: "Settings",
        icon: Settings,
        run: log("go-general"),
      },

      {
        key: "create-dashboard",
        group: "create",
        title: "Create Dashboard",
        previewLabel: "Dashboard",
        icon: LayoutDashboard,
        run: log("create-dashboard"),
      },
      {
        key: "create-list",
        group: "create",
        title: "Create List",
        previewLabel: "List",
        icon: List,
        run: log("create-list"),
      },
      {
        key: "create-note",
        group: "create",
        title: "Create Note",
        previewLabel: "Note",
        icon: StickyNote,
        run: log("create-note"),
      },
      {
        key: "create-task",
        group: "create",
        title: "Create Task",
        previewLabel: "Task",
        icon: SquareCheck,
        run: log("create-task"),
      },
      {
        key: "create-event",
        group: "create",
        title: "Create Event",
        previewLabel: "Event",
        icon: Calendar,
        run: log("create-event"),
      },

      {
        key: "show-logs",
        group: "developer",
        title: "Show logs",
        icon: Terminal,
        run: log("show-logs"),
      },

      {
        key: "ask-ai",
        group: "ask-ai",
        title: "Ask AI",
        icon: MessageCirclePlus,
        keys: ["@"],
        opensSubpage: true,
        run: log("ask-ai"),
      },
      {
        key: "new-chat",
        group: "ask-ai",
        title: "New chat",
        icon: MessageCircle,
        run: log("new-chat"),
      },
      {
        key: "open-chat",
        group: "ask-ai",
        title: "Open chat",
        icon: MessagesSquare,
        run: log("open-chat"),
      },

      {
        key: "search",
        group: "search",
        title: "Search",
        icon: Search,
        keys: ["/"],
        kind: "fallback",
        run: log("search"),
      },
    ],
    [log],
  );

  // Twenty's phone layout has no "Collapse sidebar" item and no Developer group (spec, phone).
  const [phone, setPhone] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const shownItems = useMemo(
    () =>
      phone ? items.filter((i) => i.key !== "collapse-sidebar" && i.group !== "developer") : items,
    [items, phone],
  );

  const prompt = useMemo<CommandMenuPrompt>(
    () => ({ group: "ask-ai", run: (q) => console.log("[command-menu] ask AI:", q) }),
    [],
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white text-[13px] text-[#333] dark:bg-[#171717] dark:text-[#ebebeb]">
      {/* Left nav */}
      <nav className="hidden w-[220px] shrink-0 flex-col gap-1 bg-[#fcfcfc] px-2 py-2 md:flex dark:bg-[#1b1b1b]">
        <div className="flex h-9 items-center gap-2 px-1">
          <span className="flex size-4 items-center justify-center rounded-[4px] bg-red-100 text-[10px] font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
            N
          </span>
          <span className="truncate font-medium">Northstar Demo</span>
          <ChevronDown className="ml-auto size-4 text-[#999]" strokeWidth={1.6} />
        </div>
        <div className="flex items-center gap-2 border-b border-[#ebebeb] pb-2 dark:border-[#222]">
          <button
            type="button"
            className="flex h-7 items-center gap-1.5 rounded-md bg-black/5 px-2 font-medium dark:bg-white/10"
          >
            <House className="size-4" strokeWidth={1.6} /> Home
          </button>
          <MessageCircle className="size-4 text-[#999]" strokeWidth={1.6} />
          <Settings className="size-4 text-[#999]" strokeWidth={1.6} />
        </div>
        <div className="mt-2 px-1 text-[11px] font-medium text-[#999]">Workspace</div>
        {NAV.map(({ label, icon: Icon, color, active, more }) => (
          <a
            key={label}
            href={`#${label.toLowerCase()}`}
            className={`flex h-8 items-center gap-2 rounded-md px-1.5 text-[#666] dark:text-[#b3b3b3] ${active ? "bg-black/5 text-[#333] dark:bg-white/10 dark:text-[#ebebeb]" : "hover:bg-black/[0.03]"}`}
          >
            <Icon className={`size-4 ${color}`} strokeWidth={1.6} />
            {label}
            {more && <ChevronRight className="size-3.5 text-[#b3b3b3]" strokeWidth={1.6} />}
          </a>
        ))}
        <div className="mt-auto px-1">
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="in-data-kesai-embed:hidden flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-[#666] hover:bg-black/5 dark:text-[#b3b3b3] dark:hover:bg-white/10"
          >
            {dark ? (
              <Sun className="size-4" strokeWidth={1.6} />
            ) : (
              <Moon className="size-4" strokeWidth={1.6} />
            )}
            {dark ? "Light theme" : "Dark theme"}
          </button>
        </div>
      </nav>

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col border-l border-[#ebebeb] dark:border-[#222]">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[#ebebeb] px-3 dark:border-[#222]">
          <Building2 className="size-4 text-indigo-600" strokeWidth={1.6} />
          <h1 className="font-medium">Companies</h1>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              className="flex h-6 items-center gap-1 rounded-md bg-[#3e63dd] px-2 font-medium text-white"
            >
              <Plus className="size-3.5" strokeWidth={2} /> Create
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle theme"
              title="Toggle theme"
              className="flex size-6 items-center justify-center rounded-[8px] border border-[#ebebeb] text-[#666] md:hidden dark:border-[#222] dark:text-[#b3b3b3]"
            >
              {dark ? (
                <Sun className="size-4" strokeWidth={1.6} />
              ) : (
                <Moon className="size-4" strokeWidth={1.6} />
              )}
            </button>
            <CommandMenuTrigger open={open} onClick={() => setOpen((o) => !o)} />
          </div>
        </header>

        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-[#ebebeb] px-3 dark:border-[#222]">
          <Table2 className="size-4 text-[#666] dark:text-[#b3b3b3]" strokeWidth={1.6} />
          <span className="font-medium">All Companies</span>
          <span className="text-[#b3b3b3]">· 12</span>
          <ChevronDown className="size-3.5 text-[#999]" strokeWidth={1.6} />
          <div className="ml-auto flex items-center gap-1 text-[#666] dark:text-[#b3b3b3]">
            <button
              type="button"
              className="rounded-md px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              Filter
            </button>
            <button
              type="button"
              className="rounded-md px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              Sort
            </button>
            <button
              type="button"
              className="rounded-md px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              Options
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          <table className="w-max min-w-full border-collapse text-left">
            <thead className="text-[#999]">
              <tr className="h-8 border-b border-[#ebebeb] dark:border-[#222]">
                <th className="w-8 px-2">
                  <input type="checkbox" aria-label="Select all" />
                </th>
                {[
                  ["Name", Building2],
                  ["Domain", Link2],
                  ["Created by", Zap],
                  ["Account Owner", CircleUserRound],
                  ["Creation date", Calendar],
                  ["Employees", AtSign],
                ].map(([label, Icon]) => {
                  const I = Icon as typeof Building2;
                  return (
                    <th
                      key={label as string}
                      className="w-48 border-r border-[#ebebeb] px-2 font-normal dark:border-[#222]"
                    >
                      <span className="flex items-center gap-1.5">
                        <I className="size-4" strokeWidth={1.6} /> {label as string}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {COMPANIES.map((c) => (
                <tr key={c.name} className="h-8 border-b border-[#ebebeb] dark:border-[#222]">
                  <td className="px-2">
                    <input type="checkbox" aria-label={`Select ${c.name}`} />
                  </td>
                  <td className="border-r border-[#ebebeb] px-2 dark:border-[#222]">
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`flex size-4 items-center justify-center rounded-[4px] text-[10px] font-semibold ${c.tint}`}
                      >
                        {c.name[0]}
                      </span>
                      {c.name}
                    </span>
                  </td>
                  <td className="border-r border-[#ebebeb] px-2 dark:border-[#222]">
                    <span className="inline-block max-w-32 truncate rounded-full border border-[#ebebeb] px-2 align-middle dark:border-[#333]">
                      {c.domain}
                    </span>
                  </td>
                  <td className="border-r border-[#ebebeb] px-2 dark:border-[#222]">
                    <span className="flex items-center gap-1.5">
                      <Zap className="size-3.5 text-[#999]" /> Kesai seed
                    </span>
                  </td>
                  <td className="border-r border-[#ebebeb] px-2 dark:border-[#222]" />
                  <td className="border-r border-[#ebebeb] px-2 dark:border-[#222]">
                    about 1 hour ago
                  </td>
                  <td className="border-r border-[#ebebeb] px-2 dark:border-[#222]" />
                </tr>
              ))}
              <tr className="h-8 border-b border-[#ebebeb] text-[#999] dark:border-[#222]">
                <td className="px-2">
                  <Plus className="size-4" strokeWidth={1.6} />
                </td>
                <td colSpan={6} className="px-2">
                  Add New
                </td>
              </tr>
            </tbody>
          </table>
          {lastRun && (
            <p className="in-data-kesai-embed:hidden px-3 py-2 text-[#999]">Last run: {lastRun}</p>
          )}
        </div>
      </main>

      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        groups={groups}
        items={shownItems}
        prompt={prompt}
        onRun={(value) => setLastRun(value)}
      />
    </div>
  );
}
