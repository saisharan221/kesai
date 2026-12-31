// Marks for the MCP clients. Each named client shows its own app icon in colour (served locally
// from /media/clients, so the CSP's img-src 'self' allows it), so visitors recognise their tool at
// a glance; the icons only say "works with", never imply endorsement. The bare endpoint keeps a
// drawn globe, since it is no product.
import { cn } from "@cc/ui";
import type { McpClientId } from "../lib/mcp-clients.ts";

const ICON: Partial<Record<McpClientId, string>> = {
  cursor: "/media/clients/cursor.png",
  "claude-code": "/media/clients/claude-code.png",
  "claude-desktop": "/media/clients/claude.png",
  codex: "/media/clients/codex.png",
  vscode: "/media/clients/vscode.png",
  antigravity: "/media/clients/antigravity.png",
  agents: "/media/clients/agents.png",
};

const GLOBE =
  "M8 2.25a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5ZM2.25 8h11.5M8 2.25c1.55 1.6 2.3 3.5 2.3 5.75S9.55 12.15 8 13.75M8 2.25C6.45 3.85 5.7 5.75 5.7 8s.75 4.15 2.3 5.75";

const PROMPT =
  "M3.75 2.5h8.5A1.75 1.75 0 0 1 14 4.25v5.5a1.75 1.75 0 0 1-1.75 1.75H7l-3.25 2.25V11.5A1.75 1.75 0 0 1 2 9.75v-5.5A1.75 1.75 0 0 1 3.75 2.5ZM5.25 5.75h5.5M5.25 8.25h3.5";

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
        aria-hidden="true"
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
      <path d={id === "prompt" ? PROMPT : GLOBE} />
    </svg>
  );
}
