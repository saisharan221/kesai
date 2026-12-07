import { ChevronDown, Ellipsis } from "lucide-react";
import * as React from "react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Workspace members table. Each row has a role menu and an actions menu: arrows move inside a menu,
// Enter picks, Escape closes it and returns focus to its button.
//
//   <MembersTable />
//   <MembersTable members={rows} onRoleChange={save} onRemove={remove} />

const LIGHT = `--kdm-bg:#fff;--kdm-text:#000;--kdm-head:#000;--kdm-sub:#4b5563;--kdm-border:#dee2e6;--kdm-hover:#f1f3f5;--kdm-btn:#fff;--kdm-icon:#868e96;--kdm-badge:rgba(11,96,216,.1);--kdm-badgetext:#0a55c0;--kdm-lift:100%;--kdm-alpha:.1;--kdm-ring:#1c7ed6;`;
const DARK = `--kdm-bg:#242424;--kdm-text:#fff;--kdm-head:#c9c9c9;--kdm-sub:#a8a8a8;--kdm-lift:45%;--kdm-border:#424242;--kdm-hover:#3b3b3b;--kdm-btn:#2e2e2e;--kdm-icon:#ced4da;--kdm-badge:rgba(11,96,216,.15);--kdm-badgetext:#93bdf8;--kdm-alpha:.15;--kdm-ring:#4dabf7;`;
const CSS = `
.kdm {${LIGHT} font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased; box-sizing: border-box; }
.kdm *, .kdm *::before { box-sizing: border-box; }
.dark .kdm {${DARK}}
@media (prefers-color-scheme: dark) { :root:not(.light):not(.dark) .kdm {${DARK}} }
.kdm-scroll { max-width: 100%; width: max-content; overflow-x: auto; }
.kdm { width: 868px; border-collapse: collapse; table-layout: fixed; background: var(--kdm-bg); color: var(--kdm-text); font-size: 14px; line-height: 21.7px; }
.kdm th { height: 46px; padding: 12px 10px; text-align: left; font-weight: 700; color: var(--kdm-head); }
.kdm tr { border-bottom: 1px solid var(--kdm-border); }
.kdm td { height: 64px; padding: 0 10px; vertical-align: middle; }
.kdm tbody tr:hover { background: var(--kdm-hover); }
.kdm-user { display: flex; align-items: center; gap: 12px; }
.kdm-avatar { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 1000px; font-size: 15.2px; font-weight: 700; background: rgb(var(--tint) / var(--kdm-alpha)); color: color-mix(in srgb, var(--ink) var(--kdm-lift), #fff); }
.kdm-name { display: block; font-weight: 500; line-height: 20.3px; }
.kdm-email { display: block; color: var(--kdm-sub); font-size: 12px; line-height: 18.6px; }
.kdm-badge { display: inline-block; height: 20px; padding: 0 10px; border-radius: 1000px; background: var(--kdm-badge); color: var(--kdm-badgetext); font-size: 11px; line-height: 20px; font-weight: 700; text-transform: uppercase; }
.kdm-wrap { position: relative; display: inline-block; }
.kdm button { display: inline-flex; align-items: center; gap: 9px; border: 0; margin: 0; background: none; color: inherit; font: inherit; cursor: pointer; outline: none; border-radius: 4px; }
.kdm button.kdm-role { height: 36px; padding: 0 12px 0 18px; background: var(--kdm-btn); font-weight: 600; line-height: 14px; }
.kdm button.kdm-more { padding: 4px; color: var(--kdm-icon); }
.kdm button:focus-visible { outline: 2px solid var(--kdm-ring); outline-offset: 1px; }
.kdm-menu { position: fixed; z-index: 10; min-width: 160px; padding: 4px; border: 1px solid var(--kdm-border); border-radius: 8px; background: var(--kdm-bg); box-shadow: 0 8px 24px rgba(0,0,0,.12); }
.kdm .kdm-menu button { display: flex; width: 100%; padding: 6px 10px; white-space: nowrap; }
.kdm .kdm-menu button:hover, .kdm .kdm-menu button:focus-visible, .kdm .kdm-menu button[aria-checked="true"] { background: var(--kdm-hover); }
.kdm-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;
const KitStyles = () => (
  <style href="kesai-docmost-members-table" precedence="medium">
    {CSS}
  </style>
);

export type Role = "Owner" | "Admin" | "Member";
export interface Member {
  name: string;
  email: string;
  role: Role;
}

const ROLES: Role[] = ["Owner", "Admin", "Member"];

const member = (name: string, role: Role): Member => ({
  name,
  role,
  email: `${name.split(" ")[0]?.toLowerCase()}@harbourline.example`,
});

export const DEFAULT_MEMBERS: Member[] = [
  member("Ines Calloway", "Member"),
  member("Mara Quillon", "Owner"),
  member("Rafe Ondrich", "Member"),
  member("Teodor Vask", "Admin"),
  member("Wren Hallowell", "Member"),
];

const TINTS: Record<string, [string, string]> = {
  I: ["190 75 219", "#862e9c"],
  M: ["76 110 245", "#364fc7"],
  R: ["21 170 191", "#0b7285"],
};
const BLUE: [string, string] = ["11 96 216", "#004aac"];

interface MenuProps {
  name: string;
  className: string;
  items: string[];
  checked?: string;
  end?: boolean;
  onPick: (item: string) => void;
  children: React.ReactNode;
}

function Menu({ name, className, items, checked, end, onPick, children }: MenuProps) {
  const [at, setAt] = React.useState<React.CSSProperties | null>(null);
  const open = at !== null;
  const trigger = React.useRef<HTMLButtonElement>(null);
  const list = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const all = list.current?.querySelectorAll("button");
    all?.[Math.max(0, items.indexOf(checked ?? ""))]?.focus();
  }, [open]);

  const close = () => {
    setAt(null);
    trigger.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const all = [...(list.current?.querySelectorAll("button") ?? [])];
    const at = all.indexOf(e.target as HTMLButtonElement);
    if (e.key === "Escape") close();
    else if (e.key === "ArrowDown") all[(at + 1) % all.length]?.focus();
    else if (e.key === "ArrowUp") all[(at - 1 + all.length) % all.length]?.focus();
    else return;
    e.preventDefault();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only watches focus leaving the button and its menu
    <span
      className="kdm-wrap"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setAt(null);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={className}
        aria-label={name}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          const r = trigger.current?.getBoundingClientRect();
          if (open || !r) return setAt(null);
          // Fixed to the button, so the table's sideways scroll can't clip the menu.
          const x = end ? { right: window.innerWidth - r.right } : { left: r.left };
          setAt({ top: r.bottom + 4, ...x });
        }}
      >
        {children}
      </button>
      {open && (
        <div
          ref={list}
          role="menu"
          aria-label={name}
          className="kdm-menu"
          style={at}
          onKeyDown={onKeyDown}
        >
          {items.map((item) => (
            // biome-ignore lint/a11y/useAriaPropsSupportedByRole: aria-checked is set only with role menuitemradio
            <button
              key={item}
              type="button"
              tabIndex={-1}
              role={checked ? "menuitemradio" : "menuitem"}
              aria-checked={checked ? item === checked : undefined}
              onClick={() => {
                onPick(item);
                close();
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

export interface MembersTableProps {
  members?: Member[];
  onRoleChange?: (email: string, role: Role) => void;
  onRemove?: (email: string) => void;
  label?: string;
}

export function MembersTable({
  members = DEFAULT_MEMBERS,
  onRoleChange,
  onRemove,
  label = "Workspace members",
}: MembersTableProps) {
  const [roles, setRoles] = React.useState<Record<string, Role>>({});
  const [removed, setRemoved] = React.useState<string[]>([]);

  return (
    <>
      <KitStyles />
      <div className="kdm-scroll" data-kesai-part="members-table">
        <table className="kdm" aria-label={label}>
          <colgroup>
            <col style={{ width: 406 }} />
            <col style={{ width: 149 }} />
            <col style={{ width: 230 }} />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">User</th>
              <th scope="col">Status</th>
              <th scope="col">Role</th>
              <th scope="col">
                <span className="kdm-sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members
              .filter((m) => !removed.includes(m.email))
              .map((m) => {
                const role = roles[m.email] ?? m.role;
                const [tint, ink] = TINTS[m.name[0] ?? ""] ?? BLUE;
                return (
                  <tr key={m.email} data-kesai-item="">
                    <td>
                      <div className="kdm-user">
                        <span
                          aria-hidden="true"
                          className="kdm-avatar"
                          style={{ "--tint": tint, "--ink": ink } as React.CSSProperties}
                        >
                          {m.name
                            .split(" ")
                            .map((w) => w[0])
                            .join("")}
                        </span>
                        <span>
                          <span className="kdm-name">{m.name}</span>
                          <span className="kdm-email">{m.email}</span>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="kdm-badge">Active</span>
                    </td>
                    <td>
                      <Menu
                        name={`${role}, role of ${m.name}`}
                        className="kdm-role"
                        items={ROLES}
                        checked={role}
                        onPick={(next) => {
                          setRoles((r) => ({ ...r, [m.email]: next as Role }));
                          onRoleChange?.(m.email, next as Role);
                        }}
                      >
                        {role}
                        <ChevronDown size={16} />
                      </Menu>
                    </td>
                    <td>
                      <Menu
                        name={`Actions for ${m.name}`}
                        className="kdm-more"
                        items={["Remove member"]}
                        end
                        onPick={() => {
                          setRemoved((r) => [...r, m.email]);
                          onRemove?.(m.email);
                        }}
                      >
                        <Ellipsis size={20} />
                      </Menu>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default MembersTable;
