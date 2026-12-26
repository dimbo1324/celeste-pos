import type en from "./dict/en-US.ts";

/**
 * The shape every dictionary must have: the English one, with its strings widened.
 * Arrays keep their length in the check at build time (`dictionaries.ts`).
 */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : T extends object
      ? { readonly [K in keyof T]: Widen<T[K]> }
      : T;

export type Dictionary = Widen<typeof en>;

export type DeepPartial<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly DeepPartial<U>[]
    : T extends object
      ? { readonly [K in keyof T]?: DeepPartial<T[K]> }
      : T;

/** A dictionary still being written: any part may be missing while its language is off. */
export type PartialDictionary = DeepPartial<Dictionary>;
