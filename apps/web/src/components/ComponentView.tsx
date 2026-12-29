// Component page stage: one big live preview (lazy) with a Phone toggle, Light/Dark, Reload and
// Preview/Code tabs. Code is fetched from the preview origin and always copied with its credit.
import {
  bundleSource,
  type CompareEntry,
  type CompareView,
  creditHeader,
  FRAME_HEIGHT,
  followsSystemTheme,
  MIN_STAGE,
  type SourceFile,
  THUMB_CAPTURE_WIDTH,
  VIEW_WIDTH,
} from "@cc/core";
import { button, cn, Icon, iconButton, toggle } from "@cc/ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { PREVIEW_SANDBOX } from "../lib/preview-sandbox.ts";
import {
  heldMode,
  liveMode,
  type PreviewMode,
  stagePictures,
  stageTone,
} from "../lib/preview-theme.ts";
import { site } from "../lib/site.ts";
import { copyText, toast } from "../lib/store.ts";
import { track } from "../lib/track.ts";
import { creditOf, LiveCue, loadSourceFiles, previewSrc, useStalled } from "./CompareGrid.tsx";
import { useDocumentTheme } from "./sites/useDocumentTheme.ts";
import { useSystemTheme } from "./useSystemTheme.ts";

type Tab = "preview" | "code";

const TABS: { value: Tab; label: string; icon: "eye" | "code" }[] = [
  { value: "preview", label: "Preview", icon: "eye" },
  { value: "code", label: "Code", icon: "code" },
];

export function ComponentView({ entry: e }: { entry: CompareEntry }) {
  const pageTheme = useDocumentTheme();
  const systemTheme = useSystemTheme();
  const [tab, setTab] = useState<Tab>("preview");
  const [view, setView] = useState<CompareView>("desktop");
  const [picked, setPicked] = useState<PreviewMode>();
  const held = heldMode(e, picked);
  const mode = liveMode(e, picked, pageTheme, systemTheme);
  const [nonce, setNonce] = useState(0);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState<number>(e.height.desktop);
  const [width, setWidth] = useState(0);
  const [files, setFiles] = useState<SourceFile[] | null>(null);
  const [codeError, setCodeError] = useState(false);
  const [fileIndex, setFileIndex] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const credit = creditOf(e);
  const lang = e.adapter === "html" ? "html" : "js";
  const expectedOrigin = new URL(site.PREVIEW_ORIGIN).origin;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([x]) => {
        if (x?.isIntersecting) setLive(true);
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => {
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin || event.source !== frameRef.current?.contentWindow) {
        return;
      }
      if (event.data?.type === "cmp:height" && Number.isFinite(Number(event.data.height))) {
        setHeight(Number(event.data.height));
      }
      if (event.data?.type === "cmp:ready") {
        if (e.autoOpen && view === "desktop") {
          frameRef.current?.contentWindow?.postMessage({ type: "cmp:open" }, expectedOrigin);
          revealTimer = setTimeout(() => setReady(true), 320);
        } else {
          setReady(true);
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(revealTimer);
    };
  }, [expectedOrigin, e.autoOpen, view]);

  // A new frame (view, mode or reload) waits for its own ready message.
  useEffect(() => setReady(false), [view, mode, nonce]);
  const stalled = useStalled(live && !ready, `${view}-${mode}-${nonce}`);
  useEffect(() => setHeight(e.height[view]), [e.height, view]);

  const loadFiles = useCallback(async () => {
    if (files) return files;
    const loaded = await loadSourceFiles(e);
    setFiles(loaded);
    return loaded;
  }, [files, e]);

  useEffect(() => {
    if (tab !== "code" || files) return;
    loadFiles().catch(() => {
      setCodeError(true);
      toast("Couldn't load the code.");
    });
  }, [tab, files, loadFiles]);

  const logical = VIEW_WIDTH[view];
  const scale = width ? Math.min(1, (width - 32) / logical) : 1;
  // The stage is sized in CSS, against its own width, so the server's page already has the
  // geometry the running one ends up with: nothing moves when the scripts arrive.
  const scaled = (px: number) => `min(${px}px, (100cqw - 32px) * ${(px / logical).toFixed(4)})`;
  const stageHeight = Math.min(FRAME_HEIGHT, Math.max(MIN_STAGE + 140, height + 120));
  const top = `max(16px, ${scaled(Math.round((stageHeight - height) / 2))})`;
  const src = previewSrc(e.path, { mode, r: nonce ? String(nonce) : null });
  const openHref = previewSrc(e.path, { mode });
  const pictures = stagePictures(e, view, held);
  // Phone captures only come in light: their stage does too, until the preview itself is up.
  const tone = stageTone(
    e,
    ready && followsSystemTheme(e.lib) ? mode : view === "phone" && !ready ? "light" : held,
  );

  const copyAll = async () => {
    try {
      await copyText(
        bundleSource(credit, await loadFiles(), site.SITE_NAME, lang),
        "Code copied with credit",
      );
      track("copy_part", { part: e.id, placement: "component" });
    } catch {
      toast("Couldn't load the code.");
    }
  };
  const header = creditHeader(credit, site.SITE_NAME, lang);
  const current = files?.[fileIndex];

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <fieldset className="flex items-center gap-1" aria-label="View">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={tab === t.value}
              onClick={() => setTab(t.value)}
              disabled={t.value === "code" && !e.sourceFile}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-45",
                tab === t.value ? "bg-surface-2 text-fg" : "text-fg-muted hover:text-fg",
              )}
            >
              <Icon name={t.icon} size={15} />
              {t.label}
            </button>
          ))}
        </fieldset>
        {tab === "preview" && (
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              className={toggle(view === "phone", "md")}
              aria-pressed={view === "phone"}
              onClick={() => setView(view === "phone" ? "desktop" : "phone")}
              data-tip="Preview at 390px"
            >
              <Icon name="phone" size={15} />
              Phone
            </button>
            {/* A library that reads the reader's system has nothing to switch here. */}
            {!followsSystemTheme(e.lib) && (
              <button
                type="button"
                className={iconButton(mode === "dark" ? "primary" : "secondary", "md")}
                aria-pressed={mode === "dark"}
                aria-label="Dark preview"
                data-tip={mode === "dark" ? "Dark preview on" : "Dark preview"}
                onClick={() => setPicked(mode === "dark" ? "light" : "dark")}
              >
                <Icon name="moon" size={16} />
              </button>
            )}
            <button
              type="button"
              className={iconButton("ghost", "md")}
              aria-label="Reload preview"
              data-tip="Reload"
              onClick={() => setNonce((n) => n + 1)}
              disabled={!src}
            >
              <Icon name="reload" size={16} />
            </button>
            {openHref && (
              <a
                className={iconButton("ghost", "md", "tip-end")}
                href={openHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open preview in a new tab"
                data-tip="Open in new tab"
              >
                <Icon name="external" size={16} />
              </a>
            )}
          </div>
        )}
        {tab === "code" && (
          <button
            type="button"
            className={button("secondary", "md", "ml-auto")}
            onClick={copyAll}
            data-tip="Every file, with the credit header"
          >
            <Icon name="copy" size={15} />
            Copy all
          </button>
        )}
      </div>

      <div
        ref={stageRef}
        className={cn("[container-type:inline-size]", tab !== "preview" && "hidden")}
      >
        <div
          className={cn(
            "group/stage relative overflow-hidden rounded-stage shadow-tile transition-[height] duration-300 ease-out motion-reduce:transition-none",
            tone.className,
          )}
          style={{ ...tone.style, height: scaled(stageHeight) }}
        >
          {pictures.map((p) => (
            <img
              key={p.src}
              src={p.src}
              alt={`${e.library} ${e.title}`}
              // Lazy, so the hidden theme's picture is never downloaded; first in line all the same.
              loading="lazy"
              fetchPriority="high"
              decoding="async"
              className={cn(
                "pointer-events-none absolute left-1/2 max-w-none -translate-x-1/2 text-transparent transition-opacity duration-300",
                ready ? "opacity-0" : "opacity-100",
                p.className,
              )}
              style={{
                top,
                width: scaled(view === "phone" ? logical : THUMB_CAPTURE_WIDTH),
              }}
            />
          ))}
          {!src && !pictures.length && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-fg-subtle">
              No live preview for this component yet.
            </p>
          )}
          {live && src && (
            <iframe
              key={`${view}-${mode}-${nonce}`}
              ref={frameRef}
              src={src}
              title={`${e.library} ${e.title}, live preview`}
              sandbox={PREVIEW_SANDBOX}
              className={cn(
                "absolute origin-top-left border-0 transition-opacity duration-300",
                ready ? "opacity-100" : "opacity-0",
              )}
              style={{
                top,
                width: logical,
                height: FRAME_HEIGHT,
                transform: `scale(${scale})`,
                left: width ? (width - logical * scale) / 2 : 0,
              }}
            />
          )}
          {src && (
            <LiveCue
              live={live}
              ready={ready}
              onActivate={() => setLive(true)}
              stalled={stalled}
              onRetry={() => setNonce((n) => n + 1)}
              href={src}
              className="bottom-4 left-4"
            />
          )}
          <span className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-bg/75 px-2.5 py-1 font-mono text-2xs text-fg-muted opacity-0 backdrop-blur-md transition-opacity group-hover/stage:opacity-100">
            {logical}px{scale < 1 ? `  ${Math.round(scale * 100)}%` : ""}
          </span>
        </div>
      </div>

      {tab === "code" && (
        <div className="min-h-[420px] overflow-hidden rounded-stage bg-surface">
          {!files && (
            <p className="p-6 text-sm text-fg-subtle">
              {codeError ? "Couldn't load the code." : "Loading code…"}
            </p>
          )}
          {files && (
            <>
              <fieldset
                className="flex gap-1.5 overflow-x-auto px-3 pt-3 [scrollbar-width:none]"
                aria-label="Files"
              >
                {files.map((f, i) => (
                  <button
                    key={f.path}
                    type="button"
                    aria-pressed={i === fileIndex}
                    onClick={() => setFileIndex(i)}
                    className={cn(
                      "h-8 shrink-0 rounded-full px-3.5 font-mono text-xs transition-colors",
                      i === fileIndex
                        ? "bg-surface-3 text-fg"
                        : "text-fg-subtle hover:bg-surface-2 hover:text-fg-muted",
                    )}
                  >
                    {f.path.split("/").pop()}
                  </button>
                ))}
              </fieldset>
              <div className="relative">
                <pre className="max-h-[560px] overflow-auto p-5 pr-16 font-mono text-meta leading-relaxed text-fg">
                  <code>
                    <span className="text-fg-subtle">{header}</span>
                    {"\n"}
                    {current?.content}
                  </code>
                </pre>
                {current && (
                  <button
                    type="button"
                    className={iconButton("secondary", "sm", "absolute top-4 right-4")}
                    aria-label="Copy this file with credit"
                    title="Copy this file"
                    onClick={() => {
                      copyText(`${header}\n${current.content}`, "File copied with credit");
                      track("copy_part", { part: e.id, placement: "component" });
                    }}
                  >
                    <Icon name="copy" size={15} />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
