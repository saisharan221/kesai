import * as React from "react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Docmost (AGPL-3.0); no Docmost code
//
// Page comment card: messages and a reply field. Ctrl/Cmd+Enter or the Save button posts the reply.
//
//   <CommentThread />
//   <CommentThread comments={thread} author="Mara Quillon" onReply={send} />

const LIGHT = `--kdc-bg:#fff;--kdc-border:#dee2e6;--kdc-name:#000;--kdc-sub:#4b5563;--kdc-text:#212529;--kdc-alpha:.1;--kdc-lift:100%;--kdc-ring:#1c7ed6;`;
const DARK = `--kdc-bg:#242424;--kdc-border:#424242;--kdc-name:#c9c9c9;--kdc-sub:#929292;--kdc-lift:45%;--kdc-text:#dee2e6;--kdc-alpha:.15;--kdc-ring:#4dabf7;`;
const CSS = `
.kdc {${LIGHT} font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased; box-sizing: border-box; }
.kdc *, .kdc *::before { box-sizing: border-box; }
.dark .kdc {${DARK}}
@media (prefers-color-scheme: dark) { :root:not(.light):not(.dark) .kdc {${DARK}} }
.kdc { width: 286px; padding: 12px 12px 13px; border: 1px solid var(--kdc-border); border-radius: 8px; background: var(--kdc-bg); box-shadow: 0 1px 3px rgba(0,0,0,.05), 0 10px 15px -5px rgba(0,0,0,.05), 0 7px 7px -5px rgba(0,0,0,.04); }
.kdc ol { list-style: none; margin: 0; padding: 0; }
.kdc li { margin: 0; padding: 0 0 12px; }
.kdc li:last-child { padding-bottom: 11px; }
.kdc-head { display: flex; align-items: flex-start; gap: 16px; height: 58px; padding-top: 5px; }
.kdc-avatar { flex: none; display: grid; place-items: center; width: 26px; height: 26px; margin-top: 6px; border-radius: 1000px; font-size: 10.4px; font-weight: 700; background: rgb(var(--tint) / var(--kdc-alpha)); color: color-mix(in srgb, var(--ink) var(--kdc-lift), #fff); }
.kdc p { margin: 0; }
.kdc-name { color: var(--kdc-name); font-size: 14px; line-height: 20.3px; font-weight: 500; }
.kdc p.kdc-time { margin-top: 5px; color: var(--kdc-sub); font-size: 12px; line-height: 16.8px; font-weight: 500; }
.kdc p.kdc-body { padding: 0 6px; color: var(--kdc-text); font-size: 16px; line-height: 26.4px; white-space: pre-wrap; overflow-wrap: anywhere; }
.kdc-reply { margin-top: 5px; padding-top: 10px; border-top: 1px solid var(--kdc-border); }
.kdc textarea { display: block; width: 100%; height: 26px; margin: 0; padding: 0 5px; resize: none; overflow: hidden; border: 1px solid transparent; border-radius: 4px; background: var(--kdc-bg); color: var(--kdc-text); font: inherit; font-size: 16px; line-height: 24px; field-sizing: content; outline: none; }
.kdc textarea::placeholder { color: var(--kdc-sub); }
.kdc textarea:focus { border-color: var(--kdc-ring); box-shadow: 0 0 0 1px var(--kdc-ring); }
.kdc-actions[hidden] { display: none; }
.kdc-actions { display: flex; justify-content: flex-end; margin-top: 12px; }
.kdc button { height: 26px; padding: 0 9px; border: 0; border-radius: 4px; background: #0b60d8; color: #fff; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
.kdc button:focus-visible { outline: 2px solid var(--kdc-ring); outline-offset: 2px; }
`;
const KitStyles = () => (
  <style href="kesai-docmost-comment-thread" precedence="medium">
    {CSS}
  </style>
);

export interface Comment {
  author: string;
  time: string;
  text: string;
}

export const DEFAULT_COMMENTS: Comment[] = [
  {
    author: "Mara Quillon",
    time: "16 minutes ago",
    text: "Should the radio check move before the pontoon walk?",
  },
  { author: "Teodor Vask", time: "16 minutes ago", text: "Yes, the office is staffed from seven." },
  {
    author: "Wren Hallowell",
    time: "16 minutes ago",
    text: "I will update the order after Friday.",
  },
];

const TINTS: Record<string, [string, string]> = { M: ["76 110 245", "#364fc7"] };
const BLUE: [string, string] = ["11 96 216", "#004aac"];

export interface CommentThreadProps {
  comments?: Comment[];
  /** Who replies are from. */
  author?: string;
  onReply?: (text: string) => void;
  label?: string;
}

export function CommentThread({
  comments = DEFAULT_COMMENTS,
  author = "Mara Quillon",
  onReply,
  label = "Comment thread",
}: CommentThreadProps) {
  const [replies, setReplies] = React.useState<Comment[]>([]);
  const [draft, setDraft] = React.useState("");
  const [active, setActive] = React.useState(false);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setReplies((r) => [...r, { author, time: "Just now", text }]);
    setDraft("");
    onReply?.(text);
  };

  return (
    <>
      <KitStyles />
      <section aria-label={label} data-kesai-part="comment-thread" className="kdc">
        <ol aria-live="polite">
          {[...comments, ...replies].map((c, i) => {
            const [tint, ink] = TINTS[c.author[0] ?? ""] ?? BLUE;
            return (
              <li key={i}>
                <div className="kdc-head">
                  <span
                    aria-hidden="true"
                    className="kdc-avatar"
                    style={{ "--tint": tint, "--ink": ink } as React.CSSProperties}
                  >
                    {c.author
                      .split(" ")
                      .map((w) => w[0])
                      .join("")}
                  </span>
                  <div>
                    <p className="kdc-name">{c.author}</p>
                    <p className="kdc-time">{c.time}</p>
                  </div>
                </div>
                <p className="kdc-body">{c.text}</p>
              </li>
            );
          })}
        </ol>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: only watches focus moving in and out of the field and Save */}
        <div
          className="kdc-reply"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setActive(false);
          }}
          onFocus={() => setActive(true)}
        >
          <textarea
            rows={1}
            aria-label="Reply"
            aria-keyshortcuts="Control+Enter Meta+Enter"
            placeholder="Reply..."
            data-kesai-input=""
            data-kesai-target="focus"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey)) return;
              e.preventDefault();
              send();
            }}
          />
          <div className="kdc-actions" hidden={!(active || draft)}>
            <button type="button" onClick={send}>
              Save
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export default CommentThread;
