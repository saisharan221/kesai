// Small drawn previews for the Browse menu: one scene per page, built from the site's own tokens so
// it stays sharp at any size, follows the theme, and shows exactly one idea per page instead of a
// cropped screenshot. Each scene is static (nothing repaints) and decorative: the row beside it is
// the accessible link, so every scene is aria-hidden.
import { cn, Icon } from "@cc/ui";
import type { ReactNode } from "react";
import type { NavItem } from "../lib/nav.ts";

const frame = "rounded-item bg-bg";

/** A library's own logo, as the Libraries page shows it (local copies of the catalogue's marks). */
function LibMark({ logo, size = 16 }: { logo: string; size?: number }) {
  return (
    <img
      src={`/media/libraries/${logo}.webp`}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      decoding="async"
      draggable={false}
      className="shrink-0 rounded-full"
    />
  );
}
const caption = "text-2xs text-fg-subtle";

/** One component, every library: the same Button as four libraries draw it. */
function CompareVisual() {
  const samples: { lib: string; logo: string; button: string }[] = [
    { lib: "Astryx", logo: "astryx", button: "rounded-full bg-accent text-accent-fg" },
    { lib: "Origin UI", logo: "coss", button: "rounded-mini bg-fg text-bg" },
    {
      lib: "Magic UI",
      logo: "magicui",
      button: "rounded-item text-fg shadow-[inset_0_0_0_1px_var(--line-strong)]",
    },
    { lib: "Animate UI", logo: "animate-ui", button: "rounded-full bg-surface-3 text-fg" },
  ];
  return (
    <div className="flex h-full flex-col gap-3">
      <p className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-fg">Button</span>
        <span className={caption}>16 libraries</span>
      </p>
      <div className="grid flex-1 grid-cols-2 gap-2">
        {samples.map((s) => (
          <div key={s.lib} className="flex flex-col gap-1">
            <div className={cn(frame, "flex flex-1 items-center justify-center")}>
              <span className={cn("px-3 py-1 text-2xs font-medium", s.button)}>Save</span>
            </div>
            <span className={cn(caption, "flex items-center gap-1.5")}>
              <LibMark logo={s.logo} size={12} />
              {s.lib}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Browse by type: six component types, each drawn as the control itself. */
function ComponentsVisual() {
  const tiles: { label: string; body: ReactNode }[] = [
    {
      label: "Switch",
      body: (
        <span className="flex h-4 w-7 items-center justify-end rounded-full bg-accent px-0.5">
          <span className="size-3 rounded-full bg-accent-fg" />
        </span>
      ),
    },
    {
      label: "Slider",
      body: (
        <span className="relative flex h-1 w-12 rounded-full bg-surface-3">
          <span className="h-full w-7 rounded-full bg-fg" />
          <span className="absolute top-1/2 left-6 size-3 -translate-y-1/2 rounded-full bg-fg" />
        </span>
      ),
    },
    {
      label: "Checkbox",
      body: (
        <span className="flex size-4 items-center justify-center rounded-mini bg-fg text-bg">
          <Icon name="check" size={11} />
        </span>
      ),
    },
    {
      label: "Input",
      body: (
        <span className="w-14 rounded-mini px-1.5 py-0.5 text-2xs text-fg-subtle shadow-[inset_0_0_0_1px_var(--line-strong)]">
          Email
        </span>
      ),
    },
    {
      label: "Badge",
      body: (
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-2xs text-accent-ink">
          New
        </span>
      ),
    },
    {
      label: "Tabs",
      body: (
        <span className="flex gap-2 text-2xs">
          <span className="font-medium text-fg">One</span>
          <span className="text-fg-subtle">Two</span>
        </span>
      ),
    },
  ];
  return (
    <div className="grid h-full grid-cols-2 gap-2">
      {tiles.map((t) => (
        <div key={t.label} className="flex flex-col gap-1">
          <div className={cn(frame, "flex flex-1 items-center justify-center")}>{t.body}</div>
          <span className={caption}>{t.label}</span>
        </div>
      ))}
    </div>
  );
}

/** The directory: libraries with licence and GitHub stars, as the Libraries page lists them. */
function LibrariesVisual() {
  const libs = [
    { name: "React Bits", logo: "react-bits", licence: "MIT + Commons Clause", stars: "53K" },
    { name: "Astryx", logo: "astryx", licence: "MIT", stars: "35K" },
    { name: "Magic UI", logo: "magicui", licence: "MIT", stars: "24K" },
    { name: "Origin UI", logo: "coss", licence: "MIT", stars: "11K" },
  ];
  return (
    <ul className="flex h-full flex-col justify-center gap-1.5">
      {libs.map((lib) => (
        <li key={lib.name} className={cn(frame, "flex items-center gap-2.5 px-2.5 py-2")}>
          <LibMark logo={lib.logo} size={24} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-fg">{lib.name}</span>
            <span className={cn(caption, "block truncate")}>{lib.licence}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-2xs text-fg-muted tabular-nums">
            <Icon name="star" size={11} />
            {lib.stars}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A product's own control, then the line that installs it. */
function TeardownsVisual() {
  const ranges = ["Today", "Last 7 days", "Last 30 days", "This year"];
  return (
    <div className="flex h-full flex-col gap-2">
      <p className="flex items-baseline justify-between">
        <span className="text-xs font-medium text-fg">Date filter</span>
        <span className={caption}>Umami</span>
      </p>
      <ul className={cn(frame, "flex flex-1 flex-col justify-center gap-0.5 p-2 text-2xs")}>
        {ranges.map((range) => (
          <li
            key={range}
            className={cn(
              "flex items-center justify-between rounded-mini px-2 py-1",
              range === "Last 7 days" ? "bg-surface-2 text-fg" : "text-fg-muted",
            )}
          >
            {range}
            {range === "Last 7 days" && <Icon name="check" size={11} />}
          </li>
        ))}
      </ul>
      <p className={cn(frame, "truncate px-2.5 py-2 font-mono text-2xs text-fg-muted")}>
        shadcn add umami/date-filter
      </p>
    </div>
  );
}

/** A landing page as stacked sections, one picked out and traced to its source lines. */
function SectionsVisual() {
  return (
    <div className="flex h-full flex-col gap-2">
      <div className={cn(frame, "flex flex-1 flex-col gap-1.5 p-2.5")}>
        <div className="flex flex-1 flex-col justify-center gap-1 rounded-mini bg-surface-2 px-2.5">
          <span className="h-1.5 w-3/5 rounded-full bg-fg" />
          <span className="h-1 w-2/5 rounded-full bg-fg-subtle" />
        </div>
        <div className="grid h-7 grid-cols-3 gap-1.5">
          <span className="rounded-mini bg-surface" />
          <span className="rounded-mini bg-surface" />
          <span className="rounded-mini bg-surface" />
        </div>
        <div className="h-4 rounded-mini bg-surface" />
      </div>
      <div className={cn(frame, "flex items-center justify-between px-2.5 py-2")}>
        <span className="text-xs font-medium text-fg">Hero</span>
        <span className={cn(caption, "font-mono")}>hero.tsx 13 to 119</span>
      </div>
    </div>
  );
}

const VISUALS: Partial<Record<NavItem["key"], () => ReactNode>> = {
  compare: CompareVisual,
  components: ComponentsVisual,
  libraries: LibrariesVisual,
  sites: TeardownsVisual,
  sections: SectionsVisual,
};

export function hasNavVisual(item: NavItem): boolean {
  return item.key in VISUALS;
}

/** The drawn preview for a nav item, or nothing when the page has none. */
export function NavVisual({ item }: { item: NavItem }) {
  const Visual = VISUALS[item.key];
  if (!Visual) return null;
  return (
    <div aria-hidden="true" className="size-full p-3 select-none">
      <Visual />
    </div>
  );
}
