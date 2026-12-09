"use client";

// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2023 Medusajs (Medusa UI, packages/design-system/ui)
// Copyright (c) 2021 Medusajs (Medusa, the rest of the repository)
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Source: the Medusa admin's sidebar (packages/admin/dashboard/src/components/layout/main-layout/
// main-layout.tsx): the store menu, Search, the main destinations with the current section's
// pages nested under it (layout/nav-item/nav-item.tsx), Settings, and the account menu at the
// foot (layout/user-menu/user-menu.tsx); Medusa UI's Avatar, Divider and DropdownMenu
// (packages/design-system/ui/src/components/) for its pieces.
// Made standalone: react-router's NavLink is a plain <a> (pass `renderLink` for your router), the
// permission checks, the layout-edit mode (drag to reorder, hide) and the extension slots are
// left out, and the menus' entries are props. The sidebar always shows its desktop layout; the
// admin's below-1024px variant (each section a collapsible) is left to you.
// No behaviour fixes: the admin's sidebar passes every check (a named-enough navigation landmark,
// aria-current on the current page, every link reachable, a focus ring on every stop).
// One colour change: in dark, the nested pages and the ⌘K hint use Medusa's subtle grey, not its
// muted grey, which is 3.66:1 on the dark sidebar (WCAG asks 4.5:1; axe color-contrast).
// The sidebar carries `medusa-ui` (Medusa's hairline colour) and the kit's hooks:
// data-kesai-part="sidebar" and data-kesai-item on every destination link.
//
// Usage:
//
//   <MedusaSidebar store="Halden & Moss" user="admin@example.com" currentPath={pathname}
//     items={[{ icon: <ShoppingCart />, label: "Orders", href: "/orders" }, …]}
//     onSearch={() => setSearchOpen(true)} />
import { CogSixTooth, EllipsisHorizontal, MagnifyingGlass } from "@medusajs/icons";
import { Avatar as RadixAvatar, DropdownMenu as RadixDropdownMenu } from "radix-ui";
import * as React from "react";
import { clx, Text } from "@/components/medusa-ui";

export interface SidebarLink {
  label: string;
  href: string;
}

export interface SidebarItem extends SidebarLink {
  icon?: React.ReactNode;
  /** Pages nested under the item, shown while it or one of them is current. */
  items?: SidebarLink[];
}

/** A menu entry: a link, an action, or "separator". */
export type SidebarMenuEntry =
  | "separator"
  | { label: string; icon?: React.ReactNode; href?: string; onSelect?: () => void };

export interface MedusaSidebarProps extends React.ComponentPropsWithoutRef<"aside"> {
  /** The store's name, shown in the store menu's trigger. */
  store: string;
  /** The signed-in user's name or email, shown at the foot. */
  user: string;
  items: SidebarItem[];
  /** The page being shown: the link whose href it is, or starts with plus "/", is current. */
  currentPath: string;
  settings?: SidebarLink;
  onSearch?: () => void;
  storeMenu?: SidebarMenuEntry[];
  userMenu?: SidebarMenuEntry[];
  /** Render a link with your router (default: <a>). */
  renderLink?: (props: React.ComponentPropsWithoutRef<"a"> & { href: string }) => React.ReactNode;
}

// Radix's asChild, passed by spread: in an app whose shadcn style is Base UI, `shadcn add`
// rewrites every JSX `asChild` attribute into Base UI's `render` prop, which Radix doesn't take.
const AS_CHILD = { asChild: true } as const;

// Prefix match on whole path segments: "/inventory-sources" is not "/inventory".
const isPathActive = (pathname: string, to: string) =>
  pathname === to || pathname.startsWith(`${to}/`);

const BASE_NAV_LINK_CLASSES =
  "text-ui-fg-subtle transition-fg hover:bg-ui-bg-subtle-hover flex items-center gap-x-2 rounded-md py-0.5 pl-0.5 pr-2 outline-hidden [&>svg]:text-ui-fg-subtle focus-visible:shadow-borders-focus";
const ACTIVE_NAV_LINK_CLASSES =
  "bg-ui-bg-base shadow-elevation-card-rest text-ui-fg-base hover:bg-ui-bg-base";
// dark:text-ui-fg-subtle: Medusa's muted grey on its dark sidebar is 3.66:1, under WCAG's 4.5:1.
const NESTED_NAV_LINK_CLASSES =
  "pl-[34px] pr-2 py-1 w-full text-ui-fg-muted dark:text-ui-fg-subtle";

const defaultLink = (props: React.ComponentPropsWithoutRef<"a"> & { href: string }) => (
  <a {...props} />
);

export const MedusaSidebar = React.forwardRef<HTMLElement, MedusaSidebarProps>(
  (
    {
      store,
      user,
      items,
      currentPath,
      settings = { label: "Settings", href: "/settings" },
      onSearch,
      storeMenu = [],
      userMenu = [],
      renderLink = defaultLink,
      className,
      ...props
    },
    ref,
  ) => {
    const link = (to: string, label: React.ReactNode, nested = false, end = false) => {
      const active = end ? currentPath === to : isPathActive(currentPath, to);
      const props = {
        href: to,
        "aria-current": active ? ("page" as const) : undefined,
        "data-kesai-item": "",
        className: clx(BASE_NAV_LINK_CLASSES, {
          [NESTED_NAV_LINK_CLASSES]: nested,
          [ACTIVE_NAV_LINK_CLASSES]: active,
        }),
        children: label,
      };
      return renderLink(props);
    };
    const label = (text: string) => (
      <Text as="span" size="small" weight="plus" leading="compact">
        {text}
      </Text>
    );
    const iconBox = (icon: React.ReactNode) => (
      <div className="flex size-6 items-center justify-center">{icon}</div>
    );

    return (
      <div className="flex h-full w-[220px] shrink-0 border-e border-ui-border-base">
        <aside
          ref={ref}
          data-kesai-part="sidebar"
          className={clx(
            "medusa-ui flex flex-1 flex-col justify-between overflow-y-auto bg-ui-bg-subtle",
            className,
          )}
          {...props}
        >
          <div className="flex flex-1 flex-col">
            <div className="sticky top-0 bg-ui-bg-subtle">
              <div className="w-full p-3">
                <Menu
                  entries={storeMenu}
                  renderLink={renderLink}
                  header={
                    <div className="flex items-center gap-x-3 px-2 py-1">
                      <Avatar
                        variant="squared"
                        size="small"
                        fallback={store.slice(0, 1).toUpperCase()}
                      />
                      <div className="flex flex-col overflow-hidden">
                        <Text size="small" weight="plus" leading="compact" className="truncate">
                          {store}
                        </Text>
                        <Text size="xsmall" leading="compact" className="text-ui-fg-subtle">
                          Store
                        </Text>
                      </div>
                    </div>
                  }
                  className="w-(--radix-dropdown-menu-trigger-width) min-w-0"
                >
                  <RadixDropdownMenu.Trigger
                    className={clx(
                      "grid w-full grid-cols-[24px_1fr_15px] items-center gap-x-3 rounded-md bg-ui-bg-subtle p-0.5 pe-2 outline-hidden transition-fg",
                      "hover:bg-ui-bg-subtle-hover",
                      "data-[state=open]:bg-ui-bg-subtle-hover",
                      "focus-visible:shadow-borders-focus",
                    )}
                  >
                    <Avatar
                      variant="squared"
                      size="xsmall"
                      fallback={store.slice(0, 1).toUpperCase()}
                    />
                    <div className="block overflow-hidden text-start">
                      <Text size="small" weight="plus" leading="compact" className="truncate">
                        {store}
                      </Text>
                    </div>
                    <EllipsisHorizontal className="text-ui-fg-muted" />
                  </RadixDropdownMenu.Trigger>
                </Menu>
              </div>
              <div className="px-3">
                <DashedDivider />
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-between">
              <div className="flex flex-1 flex-col">
                <nav className="py-3">
                  <div className="flex flex-col gap-y-1 px-3">
                    <button
                      type="button"
                      onClick={onSearch}
                      aria-keyshortcuts="Meta+K Control+K"
                      className={clx(
                        "flex w-full items-center gap-x-2.5 rounded-md bg-ui-bg-subtle px-2 py-1 text-ui-fg-subtle outline-hidden",
                        "hover:bg-ui-bg-subtle-hover",
                        "focus-visible:shadow-borders-focus",
                      )}
                    >
                      <MagnifyingGlass />
                      <div className="flex-1 text-start">
                        <Text as="span" size="small" leading="compact" weight="plus">
                          Search
                        </Text>
                      </div>
                      <Text
                        as="span"
                        size="small"
                        leading="compact"
                        className="text-ui-fg-muted dark:text-ui-fg-subtle"
                      >
                        ⌘K
                      </Text>
                    </button>
                    {items.map((item) => {
                      const open = [item.href, ...(item.items?.map((i) => i.href) ?? [])].some(
                        (p) => isPathActive(currentPath, p),
                      );
                      // The parent is "current" only on its own pages, not on a nested one's.
                      const onNested = item.items?.some((i) => isPathActive(currentPath, i.href));
                      return (
                        <div key={item.href}>
                          {link(
                            item.href,
                            <>
                              {iconBox(item.icon)}
                              {label(item.label)}
                            </>,
                            false,
                            !!onNested,
                          )}
                          {open && !!item.items?.length && (
                            <div className="flex flex-col gap-y-0.5 pt-0.5 pb-2">
                              <ul className="flex flex-col gap-y-0.5">
                                {item.items.map((sub) => (
                                  <li key={sub.href} className="flex h-7 items-center">
                                    <div className="w-full">
                                      {link(sub.href, label(sub.label), true)}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </nav>
              </div>
              <div className="flex flex-col gap-y-2 px-3 py-3">
                <div>
                  {link(
                    settings.href,
                    <>
                      {iconBox(<CogSixTooth />)}
                      {label(settings.label)}
                    </>,
                  )}
                </div>
              </div>
            </div>
            <div className="sticky bottom-0 bg-ui-bg-subtle">
              <div className="px-3">
                <DashedDivider />
              </div>
              <div className="p-3">
                <Menu
                  entries={userMenu}
                  renderLink={renderLink}
                  className="max-w-(--radix-dropdown-menu-trigger-width) min-w-(--radix-dropdown-menu-trigger-width)"
                >
                  <RadixDropdownMenu.Trigger
                    className={clx(
                      "grid w-full cursor-pointer grid-cols-[24px_1fr_15px] items-center gap-2 rounded-md bg-ui-bg-subtle py-1 pe-2 ps-0.5 outline-hidden",
                      "hover:bg-ui-bg-subtle-hover",
                      "data-[state=open]:bg-ui-bg-subtle-hover",
                      "focus-visible:shadow-borders-focus",
                    )}
                  >
                    <div className="flex size-6 items-center justify-center">
                      <Avatar size="xsmall" fallback={user.slice(0, 1).toUpperCase()} />
                    </div>
                    <div className="flex items-center overflow-hidden">
                      <Text size="xsmall" weight="plus" leading="compact" className="truncate">
                        {user}
                      </Text>
                    </div>
                    <EllipsisHorizontal className="text-ui-fg-muted" />
                  </RadixDropdownMenu.Trigger>
                </Menu>
              </div>
            </div>
          </div>
        </aside>
      </div>
    );
  },
);
MedusaSidebar.displayName = "MedusaSidebar";

/** Medusa UI's dashed Divider. */
const DashedDivider = () => (
  <hr className="m-0 h-px w-full border-0 bg-transparent bg-[length:4px_1px] bg-[linear-gradient(90deg,var(--color-ui-border-strong)_1px,transparent_1px)]" />
);

const MENU_ITEM =
  "bg-ui-bg-component text-ui-fg-base txt-compact-small relative flex cursor-pointer select-none items-center rounded-md px-2 py-1.5 outline-hidden transition-colors focus-visible:bg-ui-bg-component-hover focus:bg-ui-bg-component-hover active:bg-ui-bg-component-hover data-[disabled]:text-ui-fg-disabled data-[disabled]:pointer-events-none gap-x-2 [&>svg]:text-ui-fg-subtle";

/** A Medusa UI DropdownMenu around `children` (its Trigger), listing `entries`. */
function Menu({
  entries,
  header,
  className,
  renderLink,
  children,
}: {
  entries: SidebarMenuEntry[];
  header?: React.ReactNode;
  className?: string;
  renderLink: NonNullable<MedusaSidebarProps["renderLink"]>;
  children: React.ReactNode;
}) {
  return (
    <RadixDropdownMenu.Root>
      {children}
      <RadixDropdownMenu.Portal>
        <RadixDropdownMenu.Content
          sideOffset={8}
          collisionPadding={8}
          className={clx(
            "medusa-ui z-50 max-h-(--radix-popper-available-height) min-w-[220px] overflow-hidden rounded-lg bg-ui-bg-component p-1 text-ui-fg-base shadow-elevation-flyout",
            className,
          )}
        >
          {header}
          {header && entries.length > 0 && <MenuSeparator />}
          {entries.map((e, i) =>
            e === "separator" ? (
              <MenuSeparator key={i} />
            ) : e.href ? (
              <RadixDropdownMenu.Item key={e.label} {...AS_CHILD} className={MENU_ITEM}>
                {renderLink({
                  href: e.href,
                  children: (
                    <>
                      {e.icon}
                      {e.label}
                    </>
                  ),
                })}
              </RadixDropdownMenu.Item>
            ) : (
              <RadixDropdownMenu.Item key={e.label} onSelect={e.onSelect} className={MENU_ITEM}>
                {e.icon}
                {e.label}
              </RadixDropdownMenu.Item>
            ),
          )}
        </RadixDropdownMenu.Content>
      </RadixDropdownMenu.Portal>
    </RadixDropdownMenu.Root>
  );
}

const MenuSeparator = () => (
  <RadixDropdownMenu.Separator className="-mx-1 my-1 h-0.5 border-t border-b border-t-ui-border-menu-top border-b-ui-border-menu-bot bg-ui-border-component" />
);

/** Medusa UI's Avatar: an initial on a sunken square or circle. */
function Avatar({
  fallback,
  size,
  variant = "rounded",
}: {
  fallback: string;
  size: "xsmall" | "small";
  variant?: "rounded" | "squared";
}) {
  const round = variant === "rounded";
  return (
    <RadixAvatar.Root
      className={clx(
        "flex shrink-0 items-center justify-center overflow-hidden bg-ui-bg-base shadow-borders-base",
        size === "xsmall" ? "h-6 w-6" : "h-7 w-7",
        round ? "rounded-full" : "rounded-md",
      )}
    >
      <RadixAvatar.Fallback
        className={clx(
          "pointer-events-none flex aspect-square select-none items-center justify-center bg-ui-bg-component-hover object-cover object-center text-ui-fg-subtle",
          size === "xsmall" ? "txt-compact-xsmall-plus size-5" : "txt-compact-small-plus size-6",
          round ? "rounded-full" : "rounded",
        )}
      >
        {fallback}
      </RadixAvatar.Fallback>
    </RadixAvatar.Root>
  );
}
