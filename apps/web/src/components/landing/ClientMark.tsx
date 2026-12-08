// Marks for the MCP clients. Each named client shows its own app icon in colour (served locally
// from /media/clients, so the CSP's img-src 'self' allows it), so visitors recognise their tool at
// a glance; the icons only say "works with", never imply endorsement. The bare endpoint keeps a
// drawn globe, since it is no product.
import { cn } from "@cc/ui";
import type { McpClientId } from "../../lib/mcp-clients.ts";

const ICON: Partial<Record<McpClientId, string>> = {
  cursor: "/media/clients/cursor.png",
  "claude-code": "/media/clients/claude.png",
  "claude-desktop": "/media/clients/claude.png",
  codex: "/media/clients/codex.png",
  vscode: "/media/clients/vscode.png",
  windsurf: "/media/clients/windsurf.png",
  agents: "/media/clients/agents.png",
};

const GLOBE =
  "M8 2.25a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5ZM2.25 8h11.5M8 2.25c1.55 1.6 2.3 3.5 2.3 5.75S9.55 12.15 8 13.75M8 2.25C6.45 3.85 5.7 5.75 5.7 8s.75 4.15 2.3 5.75";

const SPARKLE =
  "M8 2.25c.65 2.85 1.9 4.1 4.75 4.75-2.85.65-4.1 1.9-4.75 4.75-.65-2.85-1.9-4.1-4.75-4.75 2.85-.65 4.1-1.9 4.75-4.75ZM12.5 11.5c.25.95.65 1.35 1.6 1.6-.95.25-1.35.65-1.6 1.6-.25-.95-.65-1.35-1.6-1.6.95-.25 1.35-.65 1.6-1.6Z";

export function ClientMark({
  id,
  size = 14,
  className,
}: {
  id: McpClientId;
  size?: number;
  className?: string;
}) {
  const src = ICON[id];
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={cn("shrink-0 select-none", className)}
      />
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <path d={id === "prompt" ? SPARKLE : GLOBE} />
    </svg>
  );
}
