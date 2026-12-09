import { describe, expect, it } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { KeyboardReplay, type ReplayRecording } from "./KeyboardReplay.tsx";

// Twenty's command menu as captured: ⌘K is announced, then the highlight moves in silence.
const recording: ReplayRecording = {
  src: "https://cdn.test/menu.webm",
  frames: [
    "https://cdn.test/menu.01.webp",
    "https://cdn.test/menu.02.webp",
    "https://cdn.test/menu.03.webp",
  ],
  steps: [
    { key: "⌘K", note: "Open from the record table" },
    { key: "ArrowDown", note: "Highlight moves to the next row" },
    { key: "Escape", note: "Close" },
  ],
  variant: "light",
  durationMs: 24_000,
};
const screenReader = {
  tool: "@guidepup/virtual-screen-reader@0.33.0",
  flow: "open-arrow-enter-escape",
  steps: [
    { key: "⌘K", spoken: ["textbox, Search, placeholder Type anything..."] },
    { key: "ArrowDown", spoken: [] },
    { key: "Escape", spoken: [] },
  ],
  checkedAt: "2026-12-06T21:07:20.892Z",
};
const kitScreenReader = {
  ...screenReader,
  steps: [
    { key: "⌘K", spoken: ["dialog, Command menu"] },
    { key: "ArrowDown", spoken: ["option, See deleted Companies, 2 of 19"] },
    { key: "Escape", spoken: ["button, Filter"] },
  ],
};

const count = (html: string, needle: string) => html.split(needle).length - 1;
const render = (props: Partial<Parameters<typeof KeyboardReplay>[0]> = {}) =>
  renderToStaticMarkup(
    <KeyboardReplay
      label="Twenty command menu"
      recording={recording}
      screenReader={screenReader}
      {...props}
    />,
  );

describe("KeyboardReplay", () => {
  it("opens on the first step: its frame on the stage, the next one loading behind it", () => {
    const html = render();
    expect(html).toContain('aria-label="Keyboard replay: Twenty command menu"');
    expect(html).toContain('src="https://cdn.test/menu.01.webp"');
    expect(html).toContain('src="https://cdn.test/menu.02.webp"');
    expect(html).not.toContain("menu.03.webp");
    expect(html).not.toContain("<video");
  });

  it("makes each step a button and marks the current one", () => {
    const html = render();
    expect(count(html, "data-step=")).toBe(3);
    expect(count(html, 'aria-current="step"')).toBe(1);
    expect(html).toMatch(/<button[^>]*data-step="0"[^>]*aria-current="step"[^>]*tabindex="0"/);
    expect(html).toMatch(/<button[^>]*data-step="1"[^>]*tabindex="-1"/);
    // A button is named for its step, never for the whole row of text beside it.
    expect(html).toMatch(
      /<button[^>]*data-step="0"[^>]*aria-label="Step 1, Command K"[^>]*><\/button>/,
    );
    expect(html).toMatch(/<button[^>]*data-step="1"[^>]*aria-label="Step 2, ArrowDown"/);
    expect(html).toContain("Highlight moves to the next row");
  });

  it("shows silence as its own row", () => {
    const html = render();
    expect(count(html, "Said nothing")).toBe(2);
    expect(html).toContain("textbox, Search, placeholder Type anything...");
  });

  it("has previous, play and next, and counts the steps", () => {
    const html = render();
    expect(html).toMatch(/<button[^>]*aria-label="Previous step"[^>]*aria-disabled="true"/);
    expect(html).toMatch(/<button[^>]*aria-label="Next step"/);
    expect(html).not.toMatch(/aria-label="Next step"[^>]*aria-disabled="true"/);
    expect(html).toContain("Play</button>");
    expect(html).toContain(">Step 1 of 3</p>");
  });

  it("announces the step in a polite live region", () => {
    const html = render();
    expect(html).toContain(
      '<div role="status" aria-live="polite" aria-atomic="true" class="sr-only">Step 1 of 3: Command K. Screen reader: textbox, Search, placeholder Type anything...</div>',
    );
  });

  it("swaps frames instantly under reduced motion", () => {
    const html = render();
    const layers = html.match(/<div[^>]*class="[^"]*transition-opacity[^"]*"/g) ?? [];
    expect(layers.length).toBe(2);
    expect(layers.every((layer) => layer.includes("motion-reduce:transition-none"))).toBe(true);
  });

  it("is one column without a kit transcript", () => {
    const html = render();
    expect(html).toContain(">Screen reader</span>");
    expect(html).not.toContain(">Original</span>");
    expect(html).not.toContain(">Kit</span>");
  });

  it("sets the kit beside the original when it has a transcript", () => {
    const html = render({ kitScreenReader });
    expect(html).toContain(">Original</span>");
    expect(html).toContain(">Kit</span>");
    expect(html).toContain("option, See deleted Companies, 2 of 19");
    // The original's silence stays: that contrast is the point.
    expect(count(html, "Said nothing")).toBe(2);
    expect(html).toContain("Step 1 of 3: Command K. Original: textbox");
    expect(html).toContain("Kit: dialog, Command menu.");
  });

  it("falls back to the webm with a scrubber when the stills are missing", () => {
    const html = render({ recording: { ...recording, frames: [] } });
    expect(html).toContain("<video");
    expect(html).toContain('src="https://cdn.test/menu.webm"');
    expect(html).not.toContain("<img");
    expect(html).toMatch(/<input[^>]*type="range"[^>]*aria-label="Position in the recording"/);
    expect(html).toMatch(/<input[^>]*aria-valuetext="Step 1 of 3"/);
    expect(html).toMatch(/<input[^>]*max="24000"/);
    expect(count(html, "data-step=")).toBe(3);
  });

  it("renders only the transcript when neither stills nor webm resolve", () => {
    const html = render({ recording: { ...recording, frames: [], src: null } });
    expect(html).not.toContain("<video");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<button");
    expect(html).not.toContain('role="status"');
    expect(count(html, "<li")).toBe(3);
    expect(count(html, "Said nothing")).toBe(2);
    // With no button to name the key, the keycap says it.
    expect(html).toContain('<span class="sr-only">ArrowDown</span>');
  });

  it("renders the transcript alone when there is no recording at all", () => {
    const html = render({ recording: null });
    expect(count(html, "<li")).toBe(3);
    expect(html).not.toContain("<button");
    expect(html).toContain("Said nothing");
  });

  it("does not call a step silent when no transcript was captured", () => {
    const html = render({ screenReader: null });
    expect(html).not.toContain("Said nothing");
    expect(html).not.toContain(">Screen reader</span>");
    expect(html).toContain("Step 1 of 3: Command K.</div>");
  });

  it("renders nothing without steps", () => {
    expect(render({ recording: null, screenReader: null })).toBe("");
  });
});
