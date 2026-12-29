import { describe, expect, test } from "bun:test";
import { loadKits } from "@cc/kits-tool/manifest";
import {
  isBundled,
  notice,
  partNotices,
  stylesheetNotices,
  stylesheetPackages,
} from "./notices.ts";

describe("licence notices", () => {
  test("a notice ends where the header starts to describe the port", () => {
    const source = `"use client";

// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Umami Software, Inc.
//
// Source: src/components/metrics/MetricsBar.tsx
import * as React from "react";`;
    expect(notice(source)).toBe(
      "SPDX-License-Identifier: MIT\nFrom Umami v3.5.1 (MIT); made standalone by Kesai Teardowns\n\nCopyright (c) 2022 Umami Software, Inc.",
    );
    expect(notice("export const a = 1;")).toBeNull();
  });

  test("every part made from another product's code has one", () => {
    const kits = loadKits();
    const text = partNotices(kits);
    for (const { manifest: m } of kits) {
      expect(text.includes(`${m.site}/${m.part}`)).toBe(m.kind === "extracted");
    }
    expect(text).toContain("Umami Software");
    expect(text).toContain("The above copyright notice");
  });

  test("only parts that are in the build are named", () => {
    const shown = new Set(["langfuse/command-menu"]);
    expect(isBundled("langfuse/command-menu", shown)).toBe(true);
    // On the homepage's screen, approved or not.
    expect(isBundled("umami/metrics-bar", shown)).toBe(true);
    expect(isBundled("novu/api-keys", shown)).toBe(false);
    expect(isBundled("novu/api-keys", shown, true)).toBe(true);
  });

  test("packages only a stylesheet uses are found, with their licence", () => {
    const css = `@import "tailwindcss" source(none);
@import "./fonts.css";
@import "@fontsource-variable/inter";
src: url("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2");
src: url("./local.woff2");`;
    expect(stylesheetPackages(css)).toEqual(["@fontsource-variable/inter", "tailwindcss"]);
    const text = stylesheetNotices("## tailwindcss - 4.0.0 (MIT)");
    expect(text).toContain("## tw-animate-css - ");
    expect(text).toContain("SIL Open Font License");
    expect(text).not.toContain("## tailwindcss - ");
  });
});
