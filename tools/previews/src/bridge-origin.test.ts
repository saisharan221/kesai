import { describe, expect, it } from "bun:test";
import { targetOrigin } from "../pipeline/runtime/origin.ts";

const self = "https://previews.kesai.dev";

describe("preview bridge target origin", () => {
  it("posts to itself at top level, so the build gate receives the height", () => {
    // The gate serves previews from http://127.0.0.1:<port> with no parent and no referrer.
    expect(targetOrigin("", "http://127.0.0.1:51234", true)).toBe("http://127.0.0.1:51234");
  });

  it("posts to allowed parents: kesai.dev, local dev servers, its own origin", () => {
    expect(targetOrigin("https://kesai.dev/compare/dialog", self, false)).toBe("https://kesai.dev");
    expect(targetOrigin("http://localhost:3417/sites/twenty", self, false)).toBe(
      "http://localhost:3417",
    );
    expect(targetOrigin(`${self}/x`, self, false)).toBe(self);
  });

  it("never posts to other embedders or on a malformed referrer", () => {
    expect(targetOrigin("https://evil.example/page", self, false)).toBe("https://kesai.dev");
    expect(targetOrigin("not a url", self, false)).toBe("https://kesai.dev");
    expect(targetOrigin("http://localhost.evil.example/", self, false)).toBe("https://kesai.dev");
  });
});
