import { expect, test } from "bun:test";
import { TELLS } from "@cc/core/design-playbook";
import { HABITS, TELL_COUNT } from "./habits.ts";
import { INVOICES, STATS, WEEKS } from "./invoices.ts";

test("every switch is a tell the check really looks for", () => {
  for (const { id, tell } of HABITS) {
    const found = TELLS.find((t) => t.id === tell);
    expect(found?.checks?.length, id).toBeGreaterThan(0);
  }
});

test("the page names the full list's size", () => {
  expect(TELL_COUNT).toBe(TELLS.length);
});

test("the invoices add up to the three numbers and the weeks", () => {
  const sum = (state: string) =>
    INVOICES.filter((v) => v.state === state).reduce((all, v) => all + v.sum, 0);
  const said: Record<string, number> = Object.fromEntries(STATS.map((s) => [s.label, s.sum]));
  expect(said).toEqual({
    Outstanding: sum("Due") + sum("Overdue"),
    Overdue: sum("Overdue"),
    "Paid in December": sum("Paid"),
  });
  const december = WEEKS.slice(-4).reduce((all, w) => all + w, 0);
  expect(december).toBe(sum("Paid"));
});
