/** Colours a line of sample code: enough for the short samples of the page, not a parser. */

export type Kind = "word" | "type" | "call" | "text" | "sign" | "plain";
export type Token = readonly [kind: Kind, text: string];

const WORDS = new Set(
  (
    "func if return nil defer " + // Go
    "fun when is " + // Kotlin
    "interface readonly const export " + // TypeScript
    "def for in raise"
  ) // Python
    .split(" "),
);

/** The tokens of one line, spaces included, so that joined they give the line back. */
export function tokens(line: string): Token[] {
  const found = line.match(/"[^"]*"|[A-Za-z_@][\w@]*|\s+|[^\sA-Za-z_@"]+|"/g) ?? [];
  let at = 0;
  return found.map((text): Token => {
    at += text.length;
    if (/^"/.test(text)) return ["text", text];
    if (/^\s/.test(text)) return ["plain", text];
    if (/^@/.test(text)) return ["call", text];
    if (!/^[A-Za-z_]/.test(text)) return ["sign", text];
    if (WORDS.has(text)) return ["word", text];
    if (line[at] === "(") return ["call", text];
    return [/^[A-Z]/.test(text) ? "type" : "plain", text];
  });
}

/** A text without the marks over and under its letters (vowels of Hindi, a dot, an accent): they take no room. */
export const bare = (text: string): string => text.replace(/\p{Mn}/gu, "");

/** Signs that take two columns of a fixed-width font: Chinese, Japanese and their punctuation. */
const WIDE = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uff60]/;

/** Columns a text takes in an editor; the stars of `**bold**` are not seen. */
export const columns = (text: string): number =>
  [...bare(text.replaceAll("**", ""))].reduce((sum, sign) => sum + (WIDE.test(sign) ? 2 : 1), 0);

/** What never begins a line: closing signs, and the short words that belong to the one before. */
const CLOSES = /^(?:[^\p{L}\p{N}“「（(]|[ぁ-ん]{1,2}$)/u;

/** Breaks a comment into lines of an editor. A language without spaces is cut between its words. */
export function wrap(text: string, width: number, language: string): string[] {
  const parts = WIDE.test(text)
    ? [...new Intl.Segmenter(language, { granularity: "word" }).segment(text)].map((s) => s.segment)
    : text.split(/(?<= )/);
  const lines: string[] = [""];
  for (const part of parts) {
    const last = lines.length - 1;
    const line = lines[last] as string;
    const closes = WIDE.test(text) && CLOSES.test(part);
    if (line && !closes && columns(line + part.trimEnd()) > width) lines.push(part);
    else lines[last] = line + part;
  }
  return lines.map((line) => line.trim());
}
