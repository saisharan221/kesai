import { describe, expect, it } from "bun:test";
import { classifyLicenceText, licenceClassOf, licenceLabel } from "./licence.ts";

const MIT = `MIT License

Copyright (c) 2026 X

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND. IN NO EVENT SHALL THE AUTHORS BE LIABLE.`;

describe("classifyLicenceText", () => {
  it("recognises verbatim MIT", () => {
    expect(classifyLicenceText(MIT)).toBe("MIT");
  });

  it("rejects MIT with an added restriction", () => {
    const restricted = MIT.replace(
      "subject to the following conditions:",
      "except that you may not resell it, subject to the following conditions:",
    );
    expect(classifyLicenceText(restricted)).toBe("other");
  });

  it("separates Commons Clause variants", () => {
    expect(
      classifyLicenceText(
        "MIT + Commons Clause License Condition ... distribute the Software **as part of an application, website, or product**",
      ),
    ).toBe("MIT + Commons Clause");
    expect(classifyLicenceText("Commons Clause ... you may not sell")).toBe(
      "Commons Clause (other)",
    );
  });

  it("falls back to other", () => {
    expect(classifyLicenceText("Custom Proprietary License. All rights reserved.")).toBe("other");
    expect(classifyLicenceText("")).toBe("other");
  });
});

describe("licenceClassOf / licenceLabel", () => {
  it("classifies identifiers", () => {
    expect(licenceClassOf("MIT")).toBe("osi");
    expect(licenceClassOf("Apache-2.0")).toBe("osi");
    expect(licenceClassOf("MIT + Commons Clause")).toBe("allowlisted");
    expect(licenceClassOf("NOASSERTION")).toBe("not-stated");
    expect(licenceClassOf(null)).toBe("not-stated");
    expect(licenceClassOf("Proprietary")).toBe("other");
    expect(licenceClassOf("constructor")).toBe("other");
  });

  it("labels licences for display", () => {
    expect(licenceLabel({ licence: "MIT", licenceClass: "osi" })).toBe("MIT");
    expect(
      licenceLabel({ licence: "Apache-2.0", licenceName: "Apache 2.0", licenceClass: "osi" }),
    ).toBe("Apache 2.0");
    expect(licenceLabel({ licence: "NOASSERTION", licenceClass: "not-stated" })).toBe(
      "Licence not stated",
    );
  });
});

describe("copying into closed source", () => {
  it("allows permissive licences", async () => {
    const { canCopyIntoClosedSource } = await import("./licence.ts");
    for (const id of ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD"]) {
      expect(canCopyIntoClosedSource(id), id).toBe(true);
    }
  });

  it("refuses copyleft, network copyleft and weak copyleft (the copied file keeps its licence)", async () => {
    const { canCopyIntoClosedSource, copyVerdict } = await import("./licence.ts");
    for (const id of [
      "AGPL-3.0",
      "AGPL-3.0-only",
      "AGPL-3.0-or-later",
      "GPL-2.0",
      "GPL-3.0-only",
      "GPL-2.0+",
      "LGPL-2.1",
      "LGPL-3.0-or-later",
      "MPL-2.0",
    ]) {
      expect(canCopyIntoClosedSource(id), id).toBe(false);
    }
    expect(copyVerdict("AGPL-3.0").policy).toBe("network-copyleft");
    expect(copyVerdict("GPL-3.0-only").policy).toBe("copyleft");
    expect(copyVerdict("LGPL-2.1-or-later").policy).toBe("weak-copyleft");
    expect(copyVerdict("AGPL-3.0").reason).toContain("hosted");
  });

  it("is conservative about unknown or missing licences", async () => {
    const { canCopyIntoClosedSource, copyVerdict } = await import("./licence.ts");
    expect(canCopyIntoClosedSource(null)).toBe(false);
    expect(canCopyIntoClosedSource("NOASSERTION")).toBe(false);
    expect(canCopyIntoClosedSource("BUSL-1.1")).toBe(false);
    expect(copyVerdict(undefined).policy).toBe("unknown");
  });

  it("reads SPDX expressions", async () => {
    const { canCopyIntoClosedSource } = await import("./licence.ts");
    expect(canCopyIntoClosedSource("MIT OR GPL-3.0")).toBe(true);
    expect(canCopyIntoClosedSource("(GPL-2.0 OR MIT)")).toBe(true);
    expect(canCopyIntoClosedSource("MIT AND AGPL-3.0")).toBe(false);
    expect(canCopyIntoClosedSource("Apache-2.0 AND MIT")).toBe(true);
    expect(canCopyIntoClosedSource("GPL-2.0 WITH Classpath-exception-2.0")).toBe(false);
    expect(canCopyIntoClosedSource("Apache-2.0 WITH LLVM-exception")).toBe(true);
  });
});
