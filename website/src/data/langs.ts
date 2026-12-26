/**
 * The languages of the project in the order the home page shows them, each with a sample for its editor
 * and the corner where its emblem hangs; whose the emblems are is said in `README.md`, "Credits".
 * The samples are written for the page: never paste code of the product here, this repository is public.
 * A line of `wide` is at most 64 characters long, a line of `slim` at most 38, so that a phone shows it
 * whole.
 */
import type { Lang } from "./facts";

/** A line of the sample; `{inner}` stands for a comment from the dictionary. */
export interface LangSample {
  readonly id: Lang;
  readonly name: string;
  readonly file: string;
  /** The files next to it, on the tabs that are not open. */
  readonly beside: readonly string[];
  /** How a comment begins. */
  readonly comment: "//" | "#";
  readonly wide: readonly string[];
  readonly slim: readonly string[];
  /** The command under the code and what it prints, where the sample is run. */
  readonly run?: { readonly command: string; readonly prints: readonly string[] };
  /** Where the emblem hangs: the camera looks from there, the words stand at the other end. */
  readonly corner: { readonly x: "start" | "end"; readonly y: "top" | "bottom" };
}

/** The programs of the server, as the panes behind the editor of Go name them. */
export const PROGRAMS = ["gateway", "biometrics", "identity", "payments", "audit"] as const;

/** What a payment is asked, as the console shows it: the steps of the TypeScript sample. */
export const STEPS = ["alive", "identity", "smile", "bank"] as const;

/** The models that Python prepares: what each of them is for. */
export const MODELS = ["face_detector", "face_embedding", "liveness", "smile"] as const;

export const LANGS: readonly LangSample[] = [
  {
    id: "go",
    name: "Go",
    file: "pay.go",
    beside: ["refuse.go", "bank.go"],
    comment: "//",
    wide: [
      `func (s *Service) Pay(ctx context.Context, p Payment) error {`,
      `  ctx, cancel := context.WithTimeout(ctx, s.deadline)`,
      `  defer cancel()`,
      ``,
      `  {inner}`,
      `  checks, gctx := errgroup.WithContext(ctx)`,
      `  checks.Go(func() error { return s.alive(gctx, p) })`,
      `  checks.Go(func() error { return s.identify(gctx, p) })`,
      `  checks.Go(func() error { return s.smiles(gctx, p) })`,
      ``,
      `  if err := checks.Wait(); err != nil {`,
      `    return s.refuse(p, err)`,
      `  }`,
      `  return s.bank.Charge(ctx, p)`,
      `}`,
    ],
    slim: [
      `func (s *Service) Pay(`,
      `  ctx context.Context, p Payment,`,
      `) error {`,
      `  {inner}`,
      `  g, gctx := errgroup.WithContext(ctx)`,
      `  g.Go(s.alive(gctx, p))`,
      `  g.Go(s.identify(gctx, p))`,
      `  g.Go(s.smiles(gctx, p))`,
      ``,
      `  if err := g.Wait(); err != nil {`,
      `    return s.refuse(p, err)`,
      `  }`,
      `  return s.bank.Charge(ctx, p)`,
      `}`,
    ],
    corner: { x: "start", y: "top" },
  },
  {
    id: "kotlin",
    name: "Kotlin",
    file: "PayScreen.kt",
    beside: ["Camera.kt", "Receipt.kt"],
    comment: "//",
    wide: [
      `@Composable`,
      `fun PayScreen(stage: Stage, send: (Event) -> Unit) {`,
      `  {inner}`,
      `  when (stage) {`,
      `    is Amount  -> Keypad(stage.sum, send)`,
      `    is Look    -> Camera(Guide.Oval)`,
      `    is Smile   -> Camera(Guide.Smile)`,
      `    is Check   -> Progress(stage.step)`,
      `    is Paid    -> Receipt(stage.id)`,
      `    is Refused -> Retry(stage.reason)`,
      `  }`,
      `}`,
    ],
    slim: [
      `@Composable`,
      `fun PayScreen(stage: Stage) {`,
      `  {inner}`,
      `  when (stage) {`,
      `    is Amount -> Keypad(stage.sum)`,
      `    is Look -> Camera(Oval)`,
      `    is Smile -> Camera(Smile)`,
      `    is Check -> Progress(stage.at)`,
      `    is Paid -> Receipt(stage.id)`,
      `    is Refused -> Retry(stage.why)`,
      `  }`,
      `}`,
    ],
    corner: { x: "end", y: "top" },
  },
  {
    id: "typescript",
    name: "TypeScript",
    file: "timeline.ts",
    beside: ["health.ts", "logs.ts"],
    comment: "//",
    wide: [
      `interface Step {`,
      `  readonly check: "alive" | "identity" | "smile" | "bank";`,
      `  {inner}`,
      `  readonly answer: "yes" | "no";`,
      `}`,
      ``,
      `const path: readonly Step[] = [`,
      `  { check: "alive", answer: "yes" },`,
      `  { check: "identity", answer: "yes" },`,
      `  { check: "smile", answer: "yes" },`,
      `];`,
      ``,
      `export const paid = path.every(`,
      `  (step) => step.answer === "yes",`,
      `);`,
    ],
    slim: [
      `interface Step {`,
      `  readonly check: Check;`,
      `  {inner}`,
      `  readonly answer: "yes" | "no";`,
      `}`,
      ``,
      `const path: readonly Step[] = [`,
      `  { check: "alive", answer: "yes" },`,
      `  { check: "smile", answer: "yes" },`,
      `];`,
      ``,
      `const paid = path.every(`,
      `  (step) => step.answer === "yes",`,
      `);`,
    ],
    corner: { x: "start", y: "bottom" },
  },
  {
    id: "python",
    name: "Python",
    file: "models.py",
    beside: ["fetch.py", "convert.py"],
    comment: "#",
    wide: [
      `def prepare(model: Model) -> Path:`,
      `    data = fetch(model.url)`,
      `    {inner}`,
      `    if sha256(data).hexdigest() != model.sha256:`,
      `        raise ValueError(f"{model.name}: wrong checksum")`,
      `    network = to_onnx(data)`,
      `    onnx.checker.check_model(network)`,
      `    return save(network, f"{model.name}.onnx")`,
      ``,
      `for model in MODELS:`,
      `    print("ready", prepare(model).name)`,
    ],
    slim: [
      `def prepare(model: Model) -> Path:`,
      `    data = fetch(model.url)`,
      `    {inner}`,
      `    if digest(data) != model.sha256:`,
      `        raise WrongFile(model.name)`,
      `    network = to_onnx(data)`,
      `    check_model(network)`,
      `    return save(network, model.name)`,
    ],
    run: {
      command: "python models.py",
      prints: MODELS.map((name) => `ready ${name}.onnx`),
    },
    corner: { x: "end", y: "bottom" },
  },
];

/** What the checker says about a smile that is only a "maybe": its own words, in English. */
export const TYPE_ERROR = `Type '"maybe"' is not assignable to type '"yes" | "no"'.`;
