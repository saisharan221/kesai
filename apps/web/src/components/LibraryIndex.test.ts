import { expect, test } from "bun:test";
import { byLetter } from "./LibraryIndex.tsx";

test("files a library under its first letter, whatever it is written with", () => {
  const names = ["shadcn/ui", "@acme/ui", "8bitcn", "Ark UI", "ant design", "Écrin", "日本 UI"];
  const filed = byLetter(names.map((name) => ({ name, slug: name })));
  expect(filed.map(([letter, libraries]) => [letter, libraries.map((l) => l.name)])).toEqual([
    ["#", ["8bitcn", "日本 UI"]],
    ["A", ["@acme/ui", "ant design", "Ark UI"]],
    ["E", ["Écrin"]],
    ["S", ["shadcn/ui"]],
  ]);
});
