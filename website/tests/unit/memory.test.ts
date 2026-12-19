import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recall, remember, returned } from "../../src/scripts/memory";

const storage = () => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
};

describe("notes of the tab", () => {
  let store: ReturnType<typeof storage>;
  beforeEach(() => {
    store = storage();
    vi.stubGlobal("sessionStorage", store);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps a value under its own prefix and reads it back", () => {
    remember("gallery", 42);
    expect(store.map.get("celeste-gallery")).toBe("42");
    expect(recall<number>("gallery")).toBe(42);
    expect(recall("nothing")).toBeNull();
  });

  it("forgets a value set to null", () => {
    remember("draft", { a: 1 });
    remember("draft", null);
    expect(store.map.has("celeste-draft")).toBe(false);
  });

  it("starts afresh when storage is broken", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("private");
      },
      setItem: () => {
        throw new Error("private");
      },
    });
    expect(recall("x")).toBeNull();
    expect(() => remember("x", 1)).not.toThrow();
  });

  it("knows a reload and a step back from a new visit", () => {
    for (const [type, expected] of [
      ["reload", true],
      ["back_forward", true],
      ["navigate", false],
    ] as const) {
      vi.stubGlobal("performance", { getEntriesByType: () => [{ type }] });
      expect(returned()).toBe(expected);
    }
    vi.stubGlobal("performance", { getEntriesByType: () => [] });
    expect(returned()).toBe(false);
  });
});
