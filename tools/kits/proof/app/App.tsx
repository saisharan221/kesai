// Proof app entry: one page per installed kit, chosen with ?part=<site>/<part>.
// Theme: ?theme=dark|light, else the system preference; it sets `.dark` on <html>.
// ?state=<state>: the captured state to show (states.ts). ?embed: no demo chrome, for the web
// page's live "See it" frame. The page is marked data-kesai-reproduction: everything on it is the
// kit reproducing another product's look, so the design check leaves its styles alone.
import { type JSX, useEffect, useState } from "react";
import AppsmithAppCardsDemo from "./demos/appsmith-app-cards";
import AppsmithInviteModalDemo from "./demos/appsmith-invite-modal";
import AppsmithNewQueryListDemo from "./demos/appsmith-new-query";
import AppsmithOmnibarDemo from "./demos/appsmith-omnibar";
import AppsmithQueryTabsDemo from "./demos/appsmith-query-tabs";
import AppsmithWidgetTreeDemo from "./demos/appsmith-widget-tree";
import CalcomBookerDemo from "./demos/calcom-booker";
import CalcomBookingsTabsDemo from "./demos/calcom-bookings-tabs";
import CalcomCommandMenuDemo from "./demos/calcom-command-menu";
import CalcomDateOverrideDemo from "./demos/calcom-date-override";
import CalcomEmbedDialogDemo from "./demos/calcom-embed-dialog";
import CalcomEventSetupNavDemo from "./demos/calcom-event-setup-nav";
import CalcomEventTypeMenuDemo from "./demos/calcom-event-type-menu";
import CalcomLocationSelectDemo from "./demos/calcom-location-select";
import CalcomNewEventTypeDemo from "./demos/calcom-new-event-type";
import CalcomRejectDialogDemo from "./demos/calcom-reject-dialog";
import CalcomShellSidebarDemo from "./demos/calcom-shell-sidebar";
import CalcomWeeklyScheduleDemo from "./demos/calcom-weekly-schedule";
import DocmostCommentThreadDemo from "./demos/docmost-comment-thread";
import DocmostFormattingToolbarDemo from "./demos/docmost-formatting-toolbar";
import DocmostMembersTableDemo from "./demos/docmost-members-table";
import DocmostPageActionsMenuDemo from "./demos/docmost-page-actions-menu";
import DocmostPageTreeDemo from "./demos/docmost-page-tree";
import DocmostSearchSpotlightDemo from "./demos/docmost-search-spotlight";
import DocmostSlashMenuDemo from "./demos/docmost-slash-menu";
import DocmostSpaceSwitcherDemo from "./demos/docmost-space-switcher";
import DocumensoCommandMenuDemo from "./demos/documenso-command-menu";
import DocumensoDocumentsTableDemo from "./demos/documenso-documents-table";
import DocumensoRecipientsEditorDemo from "./demos/documenso-recipients-editor";
import DocumensoSendDialogDemo from "./demos/documenso-send-dialog";
import ExcalidrawColourPickerDemo from "./demos/excalidraw-colour-picker";
import ExcalidrawHelpDialogDemo from "./demos/excalidraw-help-dialog";
import ExcalidrawToolbarDemo from "./demos/excalidraw-toolbar";
import FormbricksAddQuestionDemo from "./demos/formbricks-add-question";
import FormbricksQuestionCardDemo from "./demos/formbricks-question-card";
import FormbricksResponseFilterDemo from "./demos/formbricks-response-filter";
import FormbricksShareModalDemo from "./demos/formbricks-share-modal";
import FormbricksSurveyActionsDemo from "./demos/formbricks-survey-actions";
import FormbricksSurveyListDemo from "./demos/formbricks-survey-list";
import InfisicalEnvironmentSelectDemo from "./demos/infisical-environment-select";
import InfisicalMembersTableDemo from "./demos/infisical-members-table";
import InfisicalNewSecretDemo from "./demos/infisical-new-secret";
import InfisicalProjectSwitcherDemo from "./demos/infisical-project-switcher";
import InfisicalSecretsTableDemo from "./demos/infisical-secrets-table";
import InfisicalSidebarDemo from "./demos/infisical-sidebar";
import LangfuseColumnMenuDemo from "./demos/langfuse-column-menu";
import LangfuseCommandMenuDemo from "./demos/langfuse-command-menu";
import LangfuseDateRangeDemo from "./demos/langfuse-date-range";
import LangfuseProjectSwitcherDemo from "./demos/langfuse-project-switcher";
import LangfusePromptVersionsDemo from "./demos/langfuse-prompt-versions";
import LangfuseSidebarDemo from "./demos/langfuse-sidebar";
import MedusaCommandBarDemo from "./demos/medusa-command-bar";
import MedusaCreateProductDemo from "./demos/medusa-create-product";
import MedusaDateFilterDemo from "./demos/medusa-date-filter";
import MedusaFilterMenuDemo from "./demos/medusa-filter-menu";
import MedusaOrderSummaryDemo from "./demos/medusa-order-summary";
import MedusaOrderTimelineDemo from "./demos/medusa-order-timeline";
import MedusaPromptDialogDemo from "./demos/medusa-prompt-dialog";
import MedusaSearchDemo from "./demos/medusa-search";
import MedusaSidebarDemo from "./demos/medusa-sidebar";
import NovuActivityRunsDemo from "./demos/novu-activity-runs";
import NovuAddStepMenuDemo from "./demos/novu-add-step-menu";
import NovuApiKeysDemo from "./demos/novu-api-keys";
import NovuEnvironmentSwitcherDemo from "./demos/novu-environment-switcher";
import NovuSidebarDemo from "./demos/novu-sidebar";
import NovuSubscribersTableDemo from "./demos/novu-subscribers-table";
import NovuWorkflowsTableDemo from "./demos/novu-workflows-table";
import PlaneKanbanBoardDemo from "./demos/plane-kanban-board";
import RocketchatComposerDemo from "./demos/rocketchat-composer";
import RocketchatCreateChannelDemo from "./demos/rocketchat-create-channel";
import RocketchatDirectoryTableDemo from "./demos/rocketchat-directory-table";
import RocketchatMessageActionsDemo from "./demos/rocketchat-message-actions";
import RocketchatRoomListDemo from "./demos/rocketchat-room-list";
import RocketchatStatusMenuDemo from "./demos/rocketchat-status-menu";
import TriggerdevEnvVarsTableDemo from "./demos/triggerdev-env-vars-table";
import TriggerdevEnvironmentSwitcherDemo from "./demos/triggerdev-environment-switcher";
import TriggerdevMoreFiltersDemo from "./demos/triggerdev-more-filters";
import TriggerdevProjectSwitcherDemo from "./demos/triggerdev-project-switcher";
import TriggerdevRunsTableDemo from "./demos/triggerdev-runs-table";
import TriggerdevSideMenuDemo from "./demos/triggerdev-side-menu";
import TriggerdevTraceViewDemo from "./demos/triggerdev-trace-view";
import TwentyCommandMenuDemo from "./demos/twenty-command-menu";
import TwentyCommandMenuBare from "./demos/twenty-command-menu-bare";
import TwentyFilterMenuDemo from "./demos/twenty-filter-menu";
import TwentyKanbanBoardDemo from "./demos/twenty-kanban-board";
import TwentyNavigationDrawerDemo from "./demos/twenty-navigation-drawer";
import TwentyRecordFieldsDemo from "./demos/twenty-record-fields";
import TwentyRecordTableDemo from "./demos/twenty-record-table";
import UmamiDateFilterDemo from "./demos/umami-date-filter";
import UmamiDateRangeDemo from "./demos/umami-date-range";
import UmamiFilterBarDemo from "./demos/umami-filter-bar";
import UmamiMetricsBarDemo from "./demos/umami-metrics-bar";
import UmamiPagesTableDemo from "./demos/umami-pages-table";
import UmamiPageviewsChartDemo from "./demos/umami-pageviews-chart";
import UmamiWebsiteSettingsDemo from "./demos/umami-website-settings";
import UmamiWebsiteSwitcherDemo from "./demos/umami-website-switcher";
import UmamiWorldMapDemo from "./demos/umami-world-map";
import { reportFrame } from "./frame";
import { applyState } from "./states";

const TITLES: Record<string, string> = {
  "appsmith/app-cards": "Appsmith app cards",
  "appsmith/widget-tree": "Appsmith widget tree",
  "appsmith/new-query": "Appsmith datasource picker",
  "appsmith/omnibar": "Appsmith omnibar",
  "appsmith/invite-modal": "Appsmith invite dialog",
  "appsmith/query-tabs": "Appsmith query result pane",
  "rocketchat/composer": "Rocket.Chat composer",
  "rocketchat/create-channel": "Rocket.Chat create channel",
  "rocketchat/directory-table": "Rocket.Chat directory table",
  "rocketchat/message-actions": "Rocket.Chat message actions",
  "rocketchat/room-list": "Rocket.Chat room list",
  "rocketchat/status-menu": "Rocket.Chat status menu",
  "novu/workflows-table": "Novu workflows table",
  "novu/subscribers-table": "Novu subscribers table",
  "novu/environment-switcher": "Novu environment switcher",
  "novu/add-step-menu": "Novu add step menu",
  "novu/activity-runs": "Novu activity runs",
  "novu/sidebar": "Novu sidebar",
  "novu/api-keys": "Novu api keys",
  "langfuse/column-menu": "Langfuse column menu",
  "langfuse/command-menu": "Langfuse command menu",
  "langfuse/date-range": "Langfuse time range picker",
  "langfuse/project-switcher": "Langfuse project switcher",
  "langfuse/prompt-versions": "Langfuse prompt versions",
  "langfuse/sidebar": "Langfuse sidebar",
  "twenty/command-menu": "Twenty command menu",
  "twenty/filter-menu": "Twenty filter menu",
  "twenty/navigation-drawer": "Twenty navigation drawer",
  "twenty/kanban-board": "Twenty kanban board",
  "twenty/record-fields": "Twenty record fields",
  "twenty/record-table": "Twenty record table",
  "excalidraw/colour-picker": "Excalidraw colour picker",
  "excalidraw/help-dialog": "Excalidraw help dialog",
  "excalidraw/toolbar": "Excalidraw toolbar",
  "umami/date-range": "Umami custom date range",
  "umami/date-filter": "Umami date filter",
  "umami/filter-bar": "Umami filter bar",
  "umami/metrics-bar": "Umami metrics bar",
  "triggerdev/more-filters": "Trigger.dev more filters menu",
  "triggerdev/environment-switcher": "Trigger.dev environment switcher",
  "triggerdev/project-switcher": "Trigger.dev project switcher",
  "triggerdev/side-menu": "Trigger.dev side menu",
  "triggerdev/env-vars-table": "Trigger.dev environment variables table",
  "triggerdev/runs-table": "Trigger.dev runs table",
  "triggerdev/trace-view": "Trigger.dev run trace",
  "infisical/secrets-table": "Infisical secrets table",
  "infisical/new-secret": "Infisical new secret sheet",
  "infisical/project-switcher": "Infisical project switcher",
  "infisical/environment-select": "Infisical environment picker",
  "infisical/members-table": "Infisical members table",
  "infisical/sidebar": "Infisical project sidebar",
  "medusa/command-bar": "Medusa command bar",
  "medusa/create-product": "Medusa create product",
  "medusa/date-filter": "Medusa date filter",
  "medusa/filter-menu": "Medusa filter menu",
  "medusa/order-summary": "Medusa order summary",
  "medusa/order-timeline": "Medusa order timeline",
  "medusa/prompt-dialog": "Medusa delete prompt",
  "medusa/search": "Medusa search",
  "medusa/sidebar": "Medusa sidebar",
  "plane/kanban-board": "Plane kanban board",
  "documenso/recipients-editor": "Documenso recipients editor",
  "documenso/documents-table": "Documenso documents table",
  "documenso/send-dialog": "Documenso send dialog",
  "documenso/command-menu": "Documenso command menu",
  "docmost/page-tree": "Docmost page tree",
  "docmost/formatting-toolbar": "Docmost formatting toolbar",
  "docmost/members-table": "Docmost members table",
  "docmost/comment-thread": "Docmost comment thread",
  "calcom/booker": "Cal.com booker",
  "calcom/weekly-schedule": "Cal.com weekly hours",
  "calcom/date-override": "Cal.com date override",
  "calcom/command-menu": "Cal.com command menu",
  "docmost/slash-menu": "Docmost slash menu",
  "docmost/space-switcher": "Docmost space switcher",
  "docmost/page-actions-menu": "Docmost page actions menu",
  "docmost/search-spotlight": "Docmost search",
  "calcom/event-type-menu": "Cal.com event type menu",
  "calcom/bookings-tabs": "Cal.com bookings tabs",
  "calcom/reject-dialog": "Cal.com reject dialog",
  "calcom/location-select": "Cal.com location select",
  "calcom/event-setup-nav": "Cal.com event setup nav",
  "calcom/embed-dialog": "Cal.com embed options",
  "calcom/shell-sidebar": "Cal.com app sidebar",
  "calcom/new-event-type": "Cal.com new event type",
  "formbricks/question-card": "Formbricks question card",
  "formbricks/add-question": "Formbricks add question menu",
  "formbricks/share-modal": "Formbricks distribute dialog",
  "formbricks/response-filter": "Formbricks response filter",
  "formbricks/survey-actions": "Formbricks survey options menu",
  "formbricks/survey-list": "Formbricks survey list",
  "umami/pages-table": "Umami pages table",
  "umami/pageviews-chart": "Umami pageviews chart",
  "umami/website-settings": "Umami website settings form",
  "umami/website-switcher": "Umami website switcher",
  "umami/world-map": "Umami world map",
  "twenty/command-menu/bare": "Twenty command menu, bare host",
};

const DEMOS: Record<string, () => JSX.Element> = {
  "rocketchat/composer": RocketchatComposerDemo,
  "rocketchat/create-channel": RocketchatCreateChannelDemo,
  "rocketchat/directory-table": RocketchatDirectoryTableDemo,
  "rocketchat/message-actions": RocketchatMessageActionsDemo,
  "rocketchat/room-list": RocketchatRoomListDemo,
  "rocketchat/status-menu": RocketchatStatusMenuDemo,
  "novu/workflows-table": NovuWorkflowsTableDemo,
  "novu/subscribers-table": NovuSubscribersTableDemo,
  "novu/environment-switcher": NovuEnvironmentSwitcherDemo,
  "novu/add-step-menu": NovuAddStepMenuDemo,
  "novu/activity-runs": NovuActivityRunsDemo,
  "novu/sidebar": NovuSidebarDemo,
  "novu/api-keys": NovuApiKeysDemo,
  "langfuse/column-menu": LangfuseColumnMenuDemo,
  "langfuse/command-menu": LangfuseCommandMenuDemo,
  "langfuse/date-range": LangfuseDateRangeDemo,
  "langfuse/project-switcher": LangfuseProjectSwitcherDemo,
  "langfuse/prompt-versions": LangfusePromptVersionsDemo,
  "langfuse/sidebar": LangfuseSidebarDemo,
  "appsmith/app-cards": AppsmithAppCardsDemo,
  "appsmith/widget-tree": AppsmithWidgetTreeDemo,
  "appsmith/new-query": AppsmithNewQueryListDemo,
  "appsmith/omnibar": AppsmithOmnibarDemo,
  "appsmith/invite-modal": AppsmithInviteModalDemo,
  "appsmith/query-tabs": AppsmithQueryTabsDemo,
  "twenty/command-menu": TwentyCommandMenuDemo,
  "twenty/filter-menu": TwentyFilterMenuDemo,
  "twenty/navigation-drawer": TwentyNavigationDrawerDemo,
  "twenty/kanban-board": TwentyKanbanBoardDemo,
  "twenty/record-fields": TwentyRecordFieldsDemo,
  "twenty/record-table": TwentyRecordTableDemo,
  "excalidraw/colour-picker": ExcalidrawColourPickerDemo,
  "excalidraw/help-dialog": ExcalidrawHelpDialogDemo,
  "excalidraw/toolbar": ExcalidrawToolbarDemo,
  "umami/date-range": UmamiDateRangeDemo,
  "umami/date-filter": UmamiDateFilterDemo,
  "umami/filter-bar": UmamiFilterBarDemo,
  "umami/metrics-bar": UmamiMetricsBarDemo,
  "triggerdev/more-filters": TriggerdevMoreFiltersDemo,
  "triggerdev/environment-switcher": TriggerdevEnvironmentSwitcherDemo,
  "triggerdev/project-switcher": TriggerdevProjectSwitcherDemo,
  "triggerdev/side-menu": TriggerdevSideMenuDemo,
  "triggerdev/env-vars-table": TriggerdevEnvVarsTableDemo,
  "triggerdev/runs-table": TriggerdevRunsTableDemo,
  "triggerdev/trace-view": TriggerdevTraceViewDemo,
  "infisical/secrets-table": InfisicalSecretsTableDemo,
  "infisical/new-secret": InfisicalNewSecretDemo,
  "infisical/project-switcher": InfisicalProjectSwitcherDemo,
  "infisical/environment-select": InfisicalEnvironmentSelectDemo,
  "infisical/members-table": InfisicalMembersTableDemo,
  "infisical/sidebar": InfisicalSidebarDemo,
  "medusa/command-bar": MedusaCommandBarDemo,
  "medusa/create-product": MedusaCreateProductDemo,
  "medusa/date-filter": MedusaDateFilterDemo,
  "medusa/filter-menu": MedusaFilterMenuDemo,
  "medusa/order-summary": MedusaOrderSummaryDemo,
  "medusa/order-timeline": MedusaOrderTimelineDemo,
  "medusa/prompt-dialog": MedusaPromptDialogDemo,
  "medusa/search": MedusaSearchDemo,
  "medusa/sidebar": MedusaSidebarDemo,
  "plane/kanban-board": PlaneKanbanBoardDemo,
  "documenso/recipients-editor": DocumensoRecipientsEditorDemo,
  "documenso/documents-table": DocumensoDocumentsTableDemo,
  "documenso/send-dialog": DocumensoSendDialogDemo,
  "documenso/command-menu": DocumensoCommandMenuDemo,
  "docmost/page-tree": DocmostPageTreeDemo,
  "docmost/formatting-toolbar": DocmostFormattingToolbarDemo,
  "docmost/members-table": DocmostMembersTableDemo,
  "docmost/comment-thread": DocmostCommentThreadDemo,
  "calcom/booker": CalcomBookerDemo,
  "calcom/weekly-schedule": CalcomWeeklyScheduleDemo,
  "calcom/date-override": CalcomDateOverrideDemo,
  "calcom/command-menu": CalcomCommandMenuDemo,
  "docmost/slash-menu": DocmostSlashMenuDemo,
  "docmost/space-switcher": DocmostSpaceSwitcherDemo,
  "docmost/page-actions-menu": DocmostPageActionsMenuDemo,
  "docmost/search-spotlight": DocmostSearchSpotlightDemo,
  "calcom/event-type-menu": CalcomEventTypeMenuDemo,
  "calcom/bookings-tabs": CalcomBookingsTabsDemo,
  "calcom/reject-dialog": CalcomRejectDialogDemo,
  "calcom/location-select": CalcomLocationSelectDemo,
  "calcom/event-setup-nav": CalcomEventSetupNavDemo,
  "calcom/embed-dialog": CalcomEmbedDialogDemo,
  "calcom/shell-sidebar": CalcomShellSidebarDemo,
  "calcom/new-event-type": CalcomNewEventTypeDemo,
  "formbricks/question-card": FormbricksQuestionCardDemo,
  "formbricks/add-question": FormbricksAddQuestionDemo,
  "formbricks/share-modal": FormbricksShareModalDemo,
  "formbricks/response-filter": FormbricksResponseFilterDemo,
  "formbricks/survey-actions": FormbricksSurveyActionsDemo,
  "formbricks/survey-list": FormbricksSurveyListDemo,
  "umami/pages-table": UmamiPagesTableDemo,
  "umami/pageviews-chart": UmamiPageviewsChartDemo,
  "umami/website-settings": UmamiWebsiteSettingsDemo,
  "umami/website-switcher": UmamiWebsiteSwitcherDemo,
  "umami/world-map": UmamiWorldMapDemo,
  // The same kit in a bare host with no wiring (what a fresh install gets).
  "twenty/command-menu/bare": TwentyCommandMenuBare,
};

function useTheme() {
  useEffect(() => {
    const param = new URLSearchParams(location.search).get("theme");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle("dark", param ? param === "dark" : mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
}

export default function App() {
  useTheme();
  const [params] = useState(() => new URLSearchParams(location.search));
  const part = params.get("part") ?? "";
  const Demo = DEMOS[part];
  const known = part in DEMOS;
  useEffect(() => {
    const state = params.get("state");
    document.title = known
      ? `${TITLES[part] ?? part}${state && state !== "default" ? ` (${state})` : ""}: Kesai kit demo`
      : "Kesai kits: proof app";
    if (!known) return;
    const root = document.documentElement;
    root.setAttribute("data-kesai-reproduction", part);
    if (params.has("embed")) root.setAttribute("data-kesai-embed", "");
    let live = true;
    let stop: (() => void) | undefined;
    void applyState(part, state).finally(() => {
      // Tell the framing page this part is really here, and where: a stale or wrong demo build
      // never says so, and the page keeps its screenshot.
      if (live && params.has("embed") && window.parent !== window) stop = reportFrame(part);
    });
    return () => {
      live = false;
      stop?.();
    };
  }, [known, part, params]);
  if (Demo && known)
    return (
      <div data-kesai-reproduction={part} className="contents">
        <Demo />
      </div>
    );
  return (
    <main className="mx-auto max-w-xl p-12 text-[15px]">
      <h1 className="mb-6 text-xl font-semibold">Kesai kits: proof app</h1>
      <ul className="space-y-3">
        {Object.keys(DEMOS).map((p) => (
          <li key={p}>
            <a className="underline" href={`?part=${p}`}>
              {p}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
