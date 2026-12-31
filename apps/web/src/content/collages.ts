// The picture on each component type's card, picked by eye from every library's version. An id that
// is no longer shown is filled in from the libraries' ranking, so this never has to be complete.
import type { CloseUp, CollageLayout } from "../lib/collage.ts";

export const COLLAGES: Readonly<
  Record<string, { layout: CollageLayout; ids: string[]; closeUp?: CloseUp }>
> = {
  accordion: { layout: "single", ids: ["shadcn-space/accordion-01"] },
  avatar: {
    layout: "quad",
    ids: [
      "magicui/avatar-circles-demo",
      "hextaui/avatar-demo",
      "kibo-ui/avatar-stack",
      "ballmac/avatar-demo",
    ],
  },
  background: { layout: "single", ids: ["ns-ui/background-ascii-caustics"] },
  badge: {
    layout: "quad",
    ids: ["watermelon/edit-badge", "herocn/badge-demo", "shadcn/badge", "unlumen-ui/demo-tag"],
  },
  button: {
    layout: "quad",
    ids: [
      "kokonutui/tear-button",
      "shadcn-space/button-01",
      "ui-layouts/button-active",
      "shadcn-dashboard/button-28",
    ],
  },
  calendar: { layout: "columns", ids: ["siteplane/calendar-demo", "ballmac/calendar-demo"] },
  card: { layout: "columns", ids: ["uibrik/kpi-tile", "kokonutui/card-flip"] },
  carousel: { layout: "single", ids: ["avara-ui/arc-carousel"] },
  chart: { layout: "single", ids: ["shadcn-dashboard/area-chart-01"] },
  chat: { layout: "single", ids: ["kokonutui/ai-chat"] },
  checkbox: {
    layout: "quad",
    ids: [
      "shadcn/checkbox",
      "shadcn-space/checkbox-01",
      "shadcnuikit/checkbox1",
      "uiable/checkbox-basic",
    ],
  },
  "color-picker": { layout: "columns", ids: ["board-ui/color-picker", "iconiq/color-picker"] },
  combobox: { layout: "rows", ids: ["diceui/combobox-demo", "ballmac/combobox-demo"] },
  "command-menu": { layout: "single", ids: ["shadcnuikit/command1"] },
  "data-table": { layout: "single", ids: ["niko-table/customers-table"] },
  "date-picker": { layout: "rows", ids: ["bundui/date-picker", "ballmac/date-picker-demo"] },
  "date-range-picker": {
    layout: "columns",
    ids: ["ns-ui/date-range-tape", "beui/date-range-picker"],
  },
  dialog: {
    layout: "whole",
    ids: ["blocks-so/dialog-04"],
    // Past the blurred button it was opened from.
    closeUp: { scale: 1.35, origin: "50% 88%" },
  },
  drawer: {
    layout: "quad",
    ids: [
      "kokonutui/smooth-drawer",
      "ballmac/drawer-demo",
      "watermelon/share-sheet",
      "xevrion/sheet",
    ],
  },
  "dropdown-menu": {
    layout: "quad",
    ids: [
      "kokonutui/profile-dropdown",
      "watermelon/dropdown-disclosure",
      "shadcn/dropdown-menu",
      "xevrion/dropdown-menu",
    ],
  },
  "file-upload": { layout: "single", ids: ["uploadcn/job-application-upload"] },
  footer: { layout: "whole", ids: ["fancy/sticky-footer-demo"] },
  form: { layout: "columns", ids: ["ballmac/form-demo", "shadcn/form"] },
  hero: { layout: "whole", ids: ["avara-ui/animora-hero"] },
  input: { layout: "whole", ids: ["knowns-ui/card-input"] },
  kanban: { layout: "single", ids: ["diceui/kanban-demo"] },
  loader: {
    layout: "quad",
    ids: [
      "avara-ui/circular-progress",
      "kokonutui/ai-text-loading",
      "uibrik/liquid-progress",
      "diceui/circular-progress-demo",
    ],
  },
  marquee: { layout: "rows", ids: ["magicui/marquee-demo", "glint-ui/arc-marquee"] },
  navbar: { layout: "rows", ids: ["shadcn-space/apple-dock-01", "xevrion/dock"] },
  "otp-input": { layout: "rows", ids: ["xevrion/otp-input", "calmui/input-otp-01"] },
  popover: { layout: "single", ids: ["ballmac/popover-demo"] },
  pricing: { layout: "single", ids: ["componentry/pricing-01"] },
  rating: {
    layout: "quad",
    ids: ["xevrion/star-rating", "shadcnblocks/face-rating", "kibo-ui/rating", "uiarc/rating"],
  },
  select: { layout: "rows", ids: ["shadcn-space/select-01", "ballmac/select-demo"] },
  sidebar: { layout: "single", ids: ["siteplane/sidebar-demo"] },
  slider: { layout: "rows", ids: ["ballmac/slider-demo", "bencho/wake-slider"] },
  stepper: { layout: "single", ids: ["siteplane/stepper-demo"] },
  switch: {
    layout: "quad",
    ids: ["shadcn/switch", "liquid-glass/switch", "siteplane/switch-demo", "ballmac/switch-demo"],
  },
  tabs: { layout: "single", ids: ["kokonutui/smooth-tab"] },
  "text-effect": {
    layout: "quad",
    ids: [
      "magicui/hyper-text-demo",
      "kokonutui/type-writer",
      "motion-primitives/text-effect",
      "ns-ui/text-prism-split",
    ],
  },
  textarea: { layout: "rows", ids: ["kokonutui/ai-prompt", "hextaui/textarea-demo"] },
  timeline: { layout: "columns", ids: ["siteplane/timeline-demo", "diceui/timeline-demo"] },
  toast: { layout: "whole", ids: ["kokonutui/notification-stack"] },
  toolbar: {
    layout: "quad",
    ids: [
      "cult-ui/collab-toolbar-demo",
      "shadcn-space/button-group-01",
      "uselayouts/dynamic-toolbar",
      "watermelon/extended-toolbar",
    ],
  },
  tooltip: {
    layout: "quad",
    ids: [
      "ballmac/tooltip-demo",
      "xevrion/tooltip-group",
      "hextaui/tooltip-demo",
      "shadcn-space/tooltip-01",
    ],
  },
};
