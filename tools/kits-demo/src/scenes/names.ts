/** The parts the scenes are built from, and what each is called on the page. */
export const PART_NAMES: Record<string, string> = {
  "umami/website-switcher": "Website switcher",
  "umami/date-filter": "Date filter",
  "umami/metrics-bar": "Metrics bar",
  "umami/pageviews-chart": "Pageviews chart",
  "umami/pages-table": "Pages table",
  "umami/world-map": "World map",
  "twenty/navigation-drawer": "Navigation drawer",
  "twenty/kanban-board": "Deals board",
  "plane/kanban-board": "Work items board",
  "calcom/shell-sidebar": "App sidebar",
  "calcom/weekly-schedule": "Weekly hours",
  "calcom/booker": "Booking calendar",
  "medusa/sidebar": "Admin sidebar",
  "medusa/order-summary": "Order summary",
  "medusa/order-timeline": "Activity timeline",
  "docmost/space-switcher": "Space switcher",
  "docmost/page-tree": "Page tree",
  "docmost/formatting-toolbar": "Formatting toolbar",
  "docmost/comment-thread": "Comment thread",
};

/** The scenes on the landing page's stage, in its order ("brand" and "board" are further down). */
export const STAGE_SCENES = ["analytics", "crm", "projects", "scheduling", "orders", "docs"];
