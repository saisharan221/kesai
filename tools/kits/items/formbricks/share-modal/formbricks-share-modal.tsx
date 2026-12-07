import * as Dialog from "@radix-ui/react-dialog";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Formbricks (AGPL-3.0); no Formbricks code
//
// Distribute dialog: a list of sharing channels on the left, the survey link with copy and preview
// on the right. Built from a written spec on Radix Dialog.
//
// Usage: works with no props (a "Distribute" button that opens the dialog):
//
//   import { ShareModal } from "@/components/formbricks-share-modal";
//
//   <ShareModal url="https://example.com/s/abc" />
//
// Copy writes the URL to the clipboard, dispatches a bubbling `kesai:run` CustomEvent
// ({ detail: { value: "copy" } }) on `document` and calls `onCopy(url)`. Channels other than
// "Anonymous links" show a placeholder; pass `renderPane` to fill them. Light only, like the product.

import {
  ArrowUpRight,
  Code,
  CodeXml,
  Copy,
  ExternalLink,
  Info,
  Link,
  Mail,
  QrCode,
  Settings,
  Share2,
  SquareStack,
  User,
  X,
} from "lucide-react";
import * as React from "react";

const GROUPS = [
  {
    label: "Distribute via",
    items: [
      { id: "anonymous", label: "Anonymous links", icon: Link },
      { id: "personal", label: "Personal links", icon: User },
      { id: "website", label: "Website embed", icon: CodeXml },
      { id: "email", label: "Email embed", icon: Mail },
      { id: "social", label: "Social media", icon: Share2 },
      { id: "qr", label: "QR code", icon: QrCode },
      { id: "popup", label: "Dynamic (Pop-up)", icon: SquareStack },
    ],
  },
  {
    label: "Distribution settings",
    items: [
      { id: "link-settings", label: "Link settings", icon: Settings },
      { id: "pretty-url", label: "Pretty URL", icon: Link },
      { id: "custom-html", label: "Custom HTML", icon: Code },
    ],
  },
];

const HELP = ["Single-use links", "Data prefilling", "Source tracking", "Custom start point"];

export interface ShareModalProps {
  url?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCopy?: (url: string) => void;
  /** Where each "Learn more" link goes, by row title. */
  helpHref?: (title: string) => string;
  /** The right pane for a channel other than "Anonymous links". */
  renderPane?: (channel: string) => React.ReactNode;
  triggerClassName?: string;
}

const RING =
  "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-[#314158]";

function SwitchRow(props: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = React.useId();
  return (
    <div className="flex h-10 items-start pl-1">
      <button
        type="button"
        role="switch"
        aria-checked={props.checked}
        aria-labelledby={`${id}t`}
        aria-describedby={`${id}d`}
        onClick={() => props.onChange(!props.checked)}
        className={`mt-[7px] flex h-5 w-10 flex-none rounded-full p-0.5 focus-visible:outline-offset-2 ${RING} ${props.checked ? "justify-end bg-[#0f172a]" : "justify-start bg-[#e2e8f0]"}`}
      >
        <span className="size-4 rounded-full bg-white shadow-sm" />
      </button>
      <div className="ml-3">
        <p id={`${id}t`} className="text-[14px] leading-5 font-semibold text-[#314158]">
          {props.title}
        </p>
        <p id={`${id}d`} className="text-[12px] leading-4 text-[#62748e]">
          {props.description}
        </p>
      </div>
    </div>
  );
}

export function ShareModal({
  url = "https://app.quillfern.example/s/kqfsvnps000000000000001",
  open,
  defaultOpen,
  onOpenChange,
  onCopy,
  helpHref = () => "#",
  renderPane,
  triggerClassName = "",
}: ShareModalProps) {
  const [channel, setChannel] = React.useState("anonymous");
  const [multi, setMulti] = React.useState(true);
  const [single, setSingle] = React.useState(false);
  const [status, setStatus] = React.useState("");
  // Opened by pointer, the dialog itself takes focus; by keyboard, the first channel does.
  const byPointer = React.useRef(false);
  const content = React.useRef<HTMLDivElement>(null);
  const current = GROUPS.flatMap((g) => g.items).find((i) => i.id === channel);

  const copy = () => {
    navigator.clipboard?.writeText(url).then(
      () => setStatus("Link copied"),
      () => setStatus("Could not copy the link"),
    );
    document.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: "copy" } }),
    );
    onCopy?.(url);
  };

  return (
    <Dialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => {
        if (!next) setStatus("");
        onOpenChange?.(next);
      }}
    >
      <Dialog.Trigger
        data-kesai-trigger=""
        onKeyDown={() => {
          byPointer.current = false;
        }}
        onClick={(event) => {
          // Enter and Space reset the flag first; any other click counts as a pointer.
          byPointer.current = event.detail > 0 || !event.currentTarget.matches(":focus-visible");
        }}
        className={`h-9 rounded-md bg-[#0f172a] px-4 text-[14px] font-medium text-white focus-visible:outline-offset-2 ${RING} ${triggerClassName}`}
      >
        Distribute
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80" />
        <Dialog.Content
          ref={content}
          data-kesai-part="share-modal"
          onOpenAutoFocus={(event) => {
            if (!byPointer.current) return;
            event.preventDefault();
            content.current?.focus();
          }}
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 flex h-[700px] max-h-[calc(100dvh-16px)] w-[960px] max-w-[calc(100vw-16px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg border border-[#e5e7eb] bg-white text-left font-[ui-sans-serif,system-ui,sans-serif] text-[#314158] outline-none [-moz-osx-font-smoothing:auto] [-webkit-font-smoothing:auto] max-md:flex-col max-md:overflow-auto"
        >
          <Dialog.Title className="sr-only">Distribute survey</Dialog.Title>
          <nav
            aria-label="Distribution channels"
            className="w-[240px] flex-none overflow-auto border-r border-[#e2e8f0] p-4 max-md:w-full max-md:overflow-visible"
          >
            {GROUPS.map((group, g) => (
              <div key={group.label} className={g ? "mt-[15px]" : "mt-2"}>
                <p className="px-2 text-[12px] leading-4 font-medium text-[#62748e]">
                  {group.label}
                </p>
                <ul className={`flex flex-col gap-1 ${g ? "mt-[7px]" : "mt-[9px]"}`}>
                  {group.items.map(({ id, label, icon: Icon }) => (
                    <li key={id}>
                      <button
                        type="button"
                        data-kesai-item=""
                        data-kesai-target={
                          id === "website" ? "hover" : id === "personal" ? "focus" : undefined
                        }
                        aria-current={id === channel ? "page" : undefined}
                        onClick={() => setChannel(id)}
                        className={`flex h-8 w-[207px] items-center gap-2 rounded-md px-2 text-[14px] font-medium ${RING} ${id === channel ? "bg-[#f1f5f9] text-[#0f172a]" : "hover:bg-[#f1f5f9]"}`}
                      >
                        <Icon aria-hidden className="size-4 flex-none" />
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="flex min-w-0 flex-1 flex-col overflow-auto bg-[#f8fafc] pt-6 pr-[25px] pb-[23px] pl-6 max-md:flex-none max-md:overflow-visible">
            <h3 className="text-[18px] leading-7 font-semibold text-[#0f172a]">{current?.label}</h3>
            {channel === "anonymous" ? (
              <>
                <p className="mt-0.5 text-[14px] leading-5 text-[#62748e]">
                  Responses coming from these links will be anonymous
                </p>
                <div className="mt-[21px]">
                  <SwitchRow
                    title="Multi-use link"
                    description="Collect multiple responses from anonymous respondents with one link."
                    checked={multi}
                    onChange={setMulti}
                  />
                </div>
                <div className="mt-[11px] ml-1 flex-none rounded-lg border border-[#e2e8f0] p-4">
                  <div className="flex gap-[9px] max-md:flex-wrap">
                    <input
                      readOnly
                      value={url}
                      aria-label="Survey link"
                      className={`h-9 min-w-0 flex-1 rounded-lg border border-[#cbd5e1] bg-white px-[15px] text-[14px] text-[#314158] ${RING}`}
                    />
                    <button
                      type="button"
                      onClick={copy}
                      className={`flex h-9 w-[91px] items-center justify-center gap-[9px] rounded-md border border-[#e2e8f0] bg-[#f1f5f9] text-[14px] font-medium text-[#0f172a] focus-visible:outline-offset-2 ${RING}`}
                    >
                      Copy <Copy aria-hidden className="size-4" />
                    </button>
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex h-9 w-[108px] items-center justify-center gap-[9px] rounded-md bg-[#0f172a] text-[14px] font-medium text-white focus-visible:outline-offset-2 ${RING}`}
                    >
                      Preview <ExternalLink aria-hidden className="size-4" />
                    </a>
                  </div>
                  <div className="mt-4 flex min-h-[68px] gap-3 rounded-lg border border-[#93b4f5] px-4 py-[11px] text-[14px] leading-[22px] text-[#1e3a8a]">
                    <Info aria-hidden className="mt-[5px] size-4 flex-none" />
                    <p>
                      <span className="block font-medium tracking-tight">
                        This link powers Website embeds, Email embeds, Social media sharing and QR
                        codes.
                      </span>
                      If you disable it, these other distribution channels will also get disabled.
                    </p>
                  </div>
                </div>
                <div className="mt-[22px]">
                  <SwitchRow
                    title="Single-use links"
                    description="Allow only one response per survey link."
                    checked={single}
                    onChange={setSingle}
                  />
                </div>
                <ul className="mt-auto mb-0.5 flex flex-col gap-[9px] pt-4">
                  {HELP.map((title) => (
                    <li
                      key={title}
                      className="flex h-[33px] items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white pr-3 pl-4 text-[12px] font-medium tracking-tight text-black"
                    >
                      <ArrowUpRight aria-hidden className="size-4" />
                      {title}
                      <a href={helpHref(title)} className={`ml-auto rounded ${RING}`}>
                        Learn more<span className="sr-only"> about {title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              (renderPane?.(channel) ?? (
                <p className="mt-0.5 text-[14px] leading-5 text-[#62748e]">
                  Nothing to set up here yet.
                </p>
              ))
            )}
            <p aria-live="polite" className="sr-only">
              {status}
            </p>
          </div>
          <Dialog.Close
            aria-label="Close"
            className={`absolute top-3 right-3 flex size-4 items-center justify-center rounded-sm box-content p-0.5 text-[#314158] ${RING}`}
          >
            <X aria-hidden className="size-4" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
