import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** The worker of the terminal page (public/sw.js) in a made-up browser: its caches, its network. */

const SITE = "https://celeste.example";
type Handler = (event: Record<string, unknown>) => void;

const handlers = new Map<string, Handler>();
const stores = new Map<string, Map<string, Response>>();
const self = {
  registration: { scope: `${SITE}/ru/pay/` },
  location: { origin: SITE },
  skipWaiting: vi.fn(),
  clients: { claim: vi.fn(async () => {}) },
  addEventListener: (name: string, handler: Handler) => void handlers.set(name, handler),
};
const network = vi.fn<(path: string) => Promise<Response>>();
const pathOf = (what: string | { url: string }) =>
  new URL(typeof what === "string" ? what : what.url, SITE).pathname;

/** Node's own Request takes only whole addresses. */
class SiteRequest {
  readonly url: string;
  constructor(path: string) {
    this.url = new URL(path, SITE).href;
  }
}

const caches = {
  open: async (name: string) => {
    const store = stores.get(name) ?? new Map<string, Response>();
    stores.set(name, store);
    const add = async (what: string | SiteRequest) => {
      const answer = await network(pathOf(what));
      if (!answer.ok) throw new TypeError("not kept");
      return [pathOf(what), answer] as const;
    };
    return {
      keys: async () => [...store.keys()].map((path) => new SiteRequest(path)),
      addAll: async (all: string[]) => {
        for (const [path, answer] of await Promise.all(all.map(add))) store.set(path, answer);
      },
      add: async (what: SiteRequest) => void store.set(...(await add(what))),
      delete: async (path: string) => store.delete(path),
      match: async (what: string) => store.get(pathOf(what))?.clone(),
    };
  },
};

/** Sends an event to the worker and waits for all that it has promised. */
async function send(name: string, event: Record<string, unknown> = {}) {
  const promised: Promise<unknown>[] = [];
  let answer: Promise<Response> | undefined;
  handlers.get(name)?.({
    waitUntil: (p: Promise<unknown>) => void promised.push(p),
    respondWith: (p: Promise<Response>) => (answer = p),
    ...event,
  });
  await Promise.all(promised);
  return answer;
}
const ask = (path: string, more = {}) =>
  send("fetch", { request: { method: "GET", mode: "cors", url: SITE + path, ...more } });
const open = () => ask("/ru/pay/", { mode: "navigate" });
const copy = () => [...(stores.get("terminal /ru/pay/")?.keys() ?? [])].sort();

beforeEach(async () => {
  vi.stubGlobal("self", self);
  vi.stubGlobal("caches", caches);
  vi.stubGlobal("Request", SiteRequest);
  vi.stubGlobal("fetch", (what: string | { url: string }) => network(pathOf(what)));
  network.mockImplementation(async (path) => new Response(`new ${path}`));
  vi.resetModules();
  await import("../../public/sw.js" as string);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
  handlers.clear();
  stores.clear();
});

describe("the copy of the terminal page", () => {
  it("is at work at once, without a second visit", async () => {
    await send("install");
    await send("activate");
    expect(self.skipWaiting).toHaveBeenCalledOnce();
    expect(self.clients.claim).toHaveBeenCalledOnce();
  });

  it("holds the page and its files, and asks for a file only once", async () => {
    await send("message", { data: ["/_astro/a.js", "/_astro/b.css"] });
    expect(copy()).toEqual(["/_astro/a.js", "/_astro/b.css", "/ru/pay/"]);
    network.mockClear();
    await send("message", { data: ["/_astro/a.js", "/_astro/b.css"] });
    expect(network.mock.calls).toEqual([["/ru/pay/"]]);
  });

  it("changes with the site, and the old files go", async () => {
    await send("message", { data: ["/_astro/a.js", "/_astro/b.css"] });
    await send("message", { data: ["/_astro/a2.js", "/_astro/b.css"] });
    expect(copy()).toEqual(["/_astro/a2.js", "/_astro/b.css", "/ru/pay/"]);
  });

  it("stays whole when the connection is lost on the way to a new one", async () => {
    await send("message", { data: ["/_astro/a.js"] });
    network.mockImplementation(async (path) => {
      if (path === "/ru/pay/") throw new TypeError("no network");
      return new Response("new");
    });
    await send("message", { data: ["/_astro/a2.js"] });
    expect(copy()).toContain("/_astro/a.js");
    expect(copy()).toContain("/ru/pay/");
  });
});

describe("the page opens", () => {
  it("from the network while there is one", async () => {
    await send("message", { data: [] });
    network.mockImplementation(async () => new Response("newer"));
    expect(await (await open())?.text()).toBe("newer");
  });

  it("from the copy when there is none", async () => {
    await send("message", { data: ["/_astro/a.js"] });
    network.mockRejectedValue(new TypeError("no network"));
    expect(await (await open())?.text()).toBe("new /ru/pay/");
    expect(await (await ask("/_astro/a.js"))?.text()).toBe("new /_astro/a.js");
  });

  it("from the copy when the network only makes one wait", async () => {
    await send("message", { data: [] });
    network.mockReturnValue(new Promise(() => {}));
    vi.useFakeTimers();
    const answer = open();
    await vi.advanceTimersByTimeAsync(4000);
    expect(await (await answer)?.text()).toBe("new /ru/pay/");
  });

  it("late rather than never when there is no copy yet", async () => {
    let come = (_: Response) => {};
    network.mockReturnValue(new Promise((done) => (come = done)));
    vi.useFakeTimers();
    const answer = open();
    await vi.advanceTimersByTimeAsync(4000);
    come(new Response("at last"));
    expect(await (await answer)?.text()).toBe("at last");
  });

  it("with the browser's own error when there is neither", async () => {
    network.mockRejectedValue(new TypeError("no network"));
    expect((await open())?.type).toBe("error");
  });
});

describe("everything else", () => {
  it("goes its own way: other sites, what is sent, pictures outside the build", async () => {
    const elsewhere = { request: { method: "GET", mode: "cors", url: "https://formspree.io/f/x" } };
    expect(await send("fetch", elsewhere)).toBeUndefined();
    expect(await ask("/ru/pay/", { method: "POST" })).toBeUndefined();
    expect(await ask("/brand/icon-192.png")).toBeUndefined();
  });

  it("comes from the network when a file of the build is not in the copy", async () => {
    expect(await (await ask("/_astro/z.js"))?.text()).toBe("new /_astro/z.js");
  });
});
