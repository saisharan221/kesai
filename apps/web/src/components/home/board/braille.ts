// Text in braille, letter by letter (Unified English Braille without contractions), for the display
// beside the board's keys. A cell is the number of its Unicode sign: 1 is dot 1, 2 is dot 2, 4 is
// dot 3, and so on up to 32 for dot 6.

const LETTERS = "⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵";
const MARKS: Record<string, string> = {
  " ": "⠀",
  ",": "⠂",
  ".": "⠲",
  "-": "⠤",
  ":": "⠒",
  "'": "⠄",
};
const CAPITAL = "⠠";
const NUMBER = "⠼";

/** One word or space, sign by sign. Left out is what there is no sign for here. */
function signs(word: string) {
  let out = "";
  let counting = false;
  for (const c of word) {
    if (/\d/.test(c)) {
      if (!counting) out += NUMBER;
      counting = true;
      out += LETTERS[(Number(c) + 9) % 10];
      continue;
    }
    counting = false;
    if (/[A-Z]/.test(c)) out += CAPITAL;
    const letter = c.toLowerCase().charCodeAt(0) - 97;
    out += LETTERS[letter] ?? MARKS[c] ?? "";
  }
  return out;
}

/** The lines of a display that is so many cells long: no word is split between two of them. */
export function braille(text: string, long: number): number[][] {
  const lines = [""];
  for (const word of text.split(" ").map(signs)) {
    const line = lines.at(-1) ?? "";
    const next = line ? `${line}${MARKS[" "]}${word}` : word;
    if (next.length <= long || !line) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines.map((line) => [...line.slice(0, long)].map((sign) => sign.charCodeAt(0) - 0x2800));
}
