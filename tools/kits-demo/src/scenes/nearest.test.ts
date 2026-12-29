import { expect, test } from "bun:test";
import { nearest } from "./nearest";

test("scrolls no further than it takes to show something", () => {
  const show = (from: number, to: number) => nearest(from, to, 100, 200);
  expect(show(120, 180)).toBe(0);
  expect(show(80, 120)).toBe(-20);
  expect(show(180, 230)).toBe(30);
});

test("shows as much as fits of something taller than its box", () => {
  const show = (from: number, to: number) => nearest(from, to, 100, 200);
  expect(show(50, 260)).toBe(0);
  expect(show(150, 400)).toBe(50);
  expect(show(-200, 150)).toBe(-50);
});
