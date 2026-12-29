// Reads the Markdown the skill is written in (skills/kesai) into blocks a page can typeset. It knows
// what those files use and nothing more: front matter, a comment, headings, lists, paragraphs, and
// inline code, bold and links.
import { site } from "./site.ts";

export type Block =
  | { type: "meta"; fields: [name: string, value: string][] }
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "note"; text: string }
  | { type: "text"; text: string };

export type Span =
  | { type: "text" | "code" | "strong"; text: string }
  | { type: "link"; text: string; href: string };

export function parseSkillText(source: string): Block[] {
  const blocks: Block[] = [];
  let body = source.replace(/\r\n?/g, "\n");
  const front = /^---\n([\s\S]*?)\n---\n/.exec(body);
  if (front?.[1]) {
    const fields = front[1]
      .split("\n")
      .map((line): [string, string] | null => {
        const field = /^\s*([a-z-]+):\s*(.+)$/.exec(line);
        return field?.[1] && field[2] ? [field[1], field[2]] : null;
      })
      .filter((f): f is [string, string] => f !== null);
    blocks.push({ type: "meta", fields });
    body = body.slice(front[0].length);
  }
  let open: Extract<Block, { type: "list" | "text" }> | null = null;
  for (const raw of body.split("\n")) {
    const line = raw.trimEnd();
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    const item = /^(?:([-*])|\d+\.)\s+(.+)$/.exec(line);
    const comment = /^<!--\s*(.+?)\s*-->$/.exec(line);
    if (!line) {
      open = null;
    } else if (comment?.[1]) {
      open = null;
      blocks.push({ type: "note", text: comment[1] });
    } else if (heading?.[1] && heading[2]) {
      open = null;
      blocks.push({ type: "heading", level: heading[1].length as 1 | 2 | 3, text: heading[2] });
    } else if (item?.[2]) {
      const ordered = !item[1];
      if (open?.type !== "list" || open.ordered !== ordered) {
        open = { type: "list", ordered, items: [] };
        blocks.push(open);
      }
      open.items.push(item[2]);
    } else if (open?.type === "text") {
      open.text += ` ${line.trim()}`;
    } else {
      open = { type: "text", text: line.trim() };
      blocks.push(open);
    }
  }
  return blocks;
}

/** Where a link inside the skill leads: its own files are on GitHub, the rest as written. */
function hrefOf(href: string): string | null {
  if (/^https?:\/\//.test(href)) return href;
  if (/^[\w./-]+$/.test(href) && !href.startsWith("/")) {
    return `https://github.com/${site.GITHUB_REPO}/blob/main/skills/kesai/${href}`;
  }
  return null;
}

export function spans(text: string): Span[] {
  const out: Span[] = [];
  const mark = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let at = 0;
  for (const m of text.matchAll(mark)) {
    if (m.index > at) out.push({ type: "text", text: text.slice(at, m.index) });
    if (m[1] !== undefined) out.push({ type: "code", text: m[1] });
    else if (m[2] !== undefined) out.push({ type: "strong", text: m[2] });
    else if (m[3] !== undefined && m[4] !== undefined) {
      const href = hrefOf(m[4]);
      out.push(href ? { type: "link", text: m[3], href } : { type: "text", text: m[3] });
    }
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ type: "text", text: text.slice(at) });
  return out;
}
