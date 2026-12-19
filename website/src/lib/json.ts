/** JSON from places the page does not fully control: a data attribute, the tab's storage. */

/** The parsed value, or `fallback` when the text is missing or not JSON at all. */
export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** A point `{x, y}` with finite numbers, or null for anything else. */
export function parsePoint(raw: string | null | undefined): { x: number; y: number } | null {
  const value = parseJson<unknown>(raw, null);
  if (typeof value !== "object" || value === null) return null;
  const { x, y } = value as Record<string, unknown>;
  return typeof x === "number" && typeof y === "number" && Number.isFinite(x) && Number.isFinite(y)
    ? { x, y }
    : null;
}
