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
  placePicture,
  type SourceFile,
  THUMB_CAPTURE_WIDTH,
  VIEW_WIDTH,
} from "@cc/core";
import { button, cn, Icon, iconButton, toggle } from "@cc/ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { runsOff } from "../lib/collage.ts";
import { PREVIEW_SANDBOX } from "../lib/preview-sandbox.ts";
import {
  heldMode,
  liveMode,
  type PreviewMode,
  stagePictures,
  stageTone,
} from "../lib/preview-theme.ts";
import { site } from "../lib/site.ts";
import { closeUp, PHONE_STAGE } from "../lib/stage.ts";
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

/** Kept free at the sides of the stage, and above what is on it (CSS px). */
const INSET = 16;

/** Give it the entry's id as its key: the files, the tab and the height all belong to one component. */
export function ComponentView({
  entry: e,
  opensOn = "preview",
}: {
  entry: CompareEntry;
  opensOn?: Tab;
}) {
  const pageTheme = useDocumentTheme();
  const systemTheme = useSystemTheme();
  const [tab, setTab] = useState<Tab>(e.sourceFile ? opensOn : "preview");
  const [view, setView] = useState<CompareView>("desktop");
  const [picked, setPicked] = useState<PreviewMode>();
  const held = heldMode(e, picked);
  const mode = liveMode(e, picked, pageTheme, systemTheme);
  const [nonce, setNonce] = useState(0);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  /** The height the live preview last reported, for the page it has now. */
  const [reported, setReported] = useState<number>();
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
        setReported(Number(event.data.height));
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
  // On a phone the live preview lays itself out for one, at the size its close-up picture has.
  const close = view === "desktop" && width > 0 && width <= PHONE_STAGE;
  const frameView = close ? "phone" : view;
  useEffect(() => setReported(undefined), [frameView]);

  const loadFiles = useCallback(async () => {
    if (files) return files;
    const loaded = await loadSourceFiles(e);
    setFiles(loaded);
    return loaded;
  }, [files, e]);

  useEffect(() => {
    if (tab !== "code" || files || codeError) return;
    loadFiles().catch(() => setCodeError(true));
  }, [tab, files, codeError, loadFiles]);

  const logical = VIEW_WIDTH[frameView];
  const scale = width ? Math.min(1, (width - 2 * INSET) / logical) : 1;
  // The stage is sized in CSS, against its own width, so the server's page already has the
  // geometry the running one ends up with: nothing moves when the scripts arrive.
  const scaled = (px: number, page: CompareView = view) =>
    `min(${px}px, (100cqw - ${2 * INSET}px) * ${(px / VIEW_WIDTH[page]).toFixed(4)})`;
  const layout = (page: CompareView) => {
    // What opens by itself on a phone has only been measured closed: it needs a page's room.
    const measured = e.height[page];
    const height =
      (page === frameView && reported) ||
      (e.autoOpen && page !== view ? Math.max(measured, e.height.desktop) : measured);
    const room = Math.min(FRAME_HEIGHT, Math.max(MIN_STAGE + 140, height + 120));
    return { room, top: Math.round((room - height) / 2) };
  };
  const wide = layout(view);
  const content = view === "desktop" ? e.content : undefined;
  const place = placePicture(content);
  // A component wider than the page is pictured smaller, with its middle where the live one's is.
  const down = content ? content.top + content.height / 2 - place.middle : 0;
  const pictureWidth = view === "phone" ? VIEW_WIDTH.phone : THUMB_CAPTURE_WIDTH * place.scale;
  const pictureLeft = view === "phone" ? 0 : place.left;
  const stage: Record<`--${string}`, string> = {
    "--room": scaled(wide.room),
    "--top": `max(${INSET}px, ${scaled(Math.round(wide.top + down))})`,
    "--left": `calc(50% - ${scaled(Math.round(VIEW_WIDTH[view] / 2 - pictureLeft))})`,
    "--width": scaled(Math.round(pictureWidth)),
    ...(view === "desktop" && {
      ...(content && closeUp(content, { inset: INSET, lift: 0, from: runsOff(e) })),
      "--close-height": scaled(layout("phone").room, "phone"),
    }),
  };
  const top = `max(${INSET}px, ${scaled(layout(frameView).top, frameView)})`;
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
              // A phone shows the phone's page already.
              className={toggle(view === "phone", "md", "max-sm:hidden")}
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
              className={iconButton("ghost", "md", "max-sm:hidden")}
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
            "stage-room group/stage relative overflow-hidden rounded-stage shadow-tile transition-[height] duration-300 ease-out motion-reduce:transition-none",
            tone.className,
          )}
          style={{ ...tone.style, ...stage }}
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
              // Desktop captures; the ratio holds their place before they load.
              {...(view === "desktop" ? { width: 1280, height: 800 } : {})}
              className={cn(
                "stage-picture pointer-events-none absolute max-w-none text-transparent transition-opacity duration-300",
                ready ? "opacity-0" : "opacity-100",
                p.className,
              )}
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
          <span className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-bg/75 px-2.5 py-1 font-mono text-meta text-fg-muted opacity-0 backdrop-blur-md transition-opacity group-hover/stage:opacity-100">
            {logical}px{scale < 1 ? `  ${Math.round(scale * 100)}%` : ""}
          </span>
        </div>
      </div>

      {tab === "code" && (
        <div className="min-h-[420px] overflow-hidden rounded-stage bg-surface shadow-tile">
          {!files && !codeError && <p className="p-6 text-sm text-fg-subtle">Loading code…</p>}
          {!files && codeError && (
            <div className="flex flex-col items-start gap-4 p-6">
              <p className="text-sm text-fg-muted">Couldn&apos;t load the code.</p>
              <button
                type="button"
                className={button("secondary", "md")}
                onClick={() => setCodeError(false)}
              >
                Try again
              </button>
            </div>
          )}
          {files && (
            <>
              <fieldset
                className="flex min-w-0 gap-1.5 overflow-x-auto px-3 pt-3 [scrollbar-width:none]"
                aria-label="Files"
              >
                {files.map((f, i) => (
                  <button
                    key={f.path}
                    type="button"
                    aria-pressed={i === fileIndex}
                    onClick={() => setFileIndex(i)}
                    className={cn(
                      "h-8 shrink-0 rounded-full px-3.5 font-mono text-meta transition-colors",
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
                    className={iconButton("secondary", "sm", "tip-end absolute top-4 right-4")}
                    aria-label="Copy this file with credit"
                    data-tip="Copy this file"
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
