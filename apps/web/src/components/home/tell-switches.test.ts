import { expect, test } from "bun:test";
import { TELLS } from "@cc/core/design-playbook";
import { TELL_COUNT, TELL_SWITCHES } from "./tell-switches.ts";

test("every switch is a tell the check really looks for", () => {
  for (const { id, tell } of TELL_SWITCHES) {
    const found = TELLS.find((t) => t.id === tell);
    expect(found?.checks?.length, id).toBeGreaterThan(0);
  }
});

test("the page names the full list's size", () => {
  expect(TELL_COUNT).toBe(TELLS.length);
});
