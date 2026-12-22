/**
 * The languages of the project in the order the home page shows them, each with a sample for its
 * editor and the corner where its emblem hangs; whose the emblems are is said in `README.md`, "Credits".
 * The samples were written for the page, they are not the source code of Celeste POS; no line of code is
 * longer than 38 characters, so that a phone shows it whole.
 */
import type { Lang } from "./facts";

/** A line of the sample; `{inner}` stands for a comment from the dictionary. */
export interface LangSample {
  readonly id: Lang;
  readonly name: string;
  readonly file: string;
  /** How a comment begins. */
  readonly comment: "//" | "#";
  readonly code: readonly string[];
  /** The command under the code, where the sample is run. */
  readonly run?: string;
  /** Where the emblem hangs: the camera looks from there, the words stand at the other end. */
  readonly corner: { readonly x: "start" | "end"; readonly y: "top" | "bottom" };
}

export const LANGS: readonly LangSample[] = [
  {
    id: "go",
    name: "Go",
    file: "pay.go",
    comment: "//",
    code: [
      `func Pay(face Face) error {`,
      `  var g errgroup.Group`,
      `  {inner}`,
      `  g.Go(face.Known)`,
      `  g.Go(face.Alive)`,
      `  g.Go(face.Smiles)`,
      ``,
      `  if err := g.Wait(); err != nil {`,
      `    return err`,
      `  }`,
      `  return bank.Charge(face)`,
      `}`,
    ],
    run: "go run .",
    corner: { x: "start", y: "top" },
  },
  {
    id: "kotlin",
    name: "Kotlin",
    file: "PayScreen.kt",
    comment: "//",
    code: [
      `@Composable`,
      `fun PayScreen(now: Pay) = when (now) {`,
      `  {inner}`,
      `  is Amount  -> Keypad(now.sum)`,
      `  is Look    -> Camera(Oval)`,
      `  is Smile   -> Camera(Line)`,
      `  is Check   -> Progress()`,
      `  is Paid    -> Receipt(now.id)`,
      `  is Refused -> Retry(now.why)`,
      `}`,
    ],
    corner: { x: "end", y: "top" },
  },
  {
    id: "typescript",
    name: "TypeScript",
    file: "payment.ts",
    comment: "//",
    code: [
      `type Answer = "yes" | "no";`,
      ``,
      `interface Payment {`,
      `  terminal: string;`,
      `  smile: Answer;`,
      `}`,
      ``,
      `{inner}`,
      `const payment: Payment = {`,
      `  terminal: "counter-1",`,
      `  smile: "yes",`,
      `};`,
    ],
    corner: { x: "start", y: "bottom" },
  },
  {
    id: "python",
    name: "Python",
    file: "models.py",
    comment: "#",
    code: [
      `for model in models:`,
      `  data = fetch(model.url)`,
      `  {inner}`,
      `  if sha256(data) != model.sha256:`,
      `    raise ValueError("not ours")`,
      `  save(to_onnx(data))`,
      ``,
      `print("Ready.")`,
    ],
    run: "python models.py",
    corner: { x: "end", y: "bottom" },
  },
];

/** What the checker says about a smile that is only a "maybe": its own words, in English. */
export const TYPE_ERROR = `Type '"maybe"' is not assignable to type 'Answer'.`;
