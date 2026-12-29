import { describe, expect, test } from "bun:test";
import { loadKits } from "@cc/kits-tool/manifest";
import { notice, partNotices } from "./notices.ts";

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
});
