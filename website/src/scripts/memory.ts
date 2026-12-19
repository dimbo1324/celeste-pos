/**
 * Small notes a page leaves for itself in this tab, so a reload or a step back finds everything
 * where it was. The browser keeps the scroll; these keep what it does not. They live in
 * sessionStorage: nothing leaves the visitor's tab, and closing it forgets them.
 */
export function recall<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(`celeste-${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function remember(key: string, value: unknown): void {
  try {
    if (value === null) sessionStorage.removeItem(`celeste-${key}`);
    else sessionStorage.setItem(`celeste-${key}`, JSON.stringify(value));
  } catch {
    /* private mode: the page simply starts afresh */
  }
}

/** True when the visitor reloaded the page or came back to it, not when they opened it anew. */
export const returned = (): boolean => {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type === "reload" || entry?.type === "back_forward";
};
