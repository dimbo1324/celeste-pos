/**
 * The page of the terminal without a network. Only `/pay/` registers this worker (src/scripts/keep.ts),
 * each language for its own page, so the rest of the site never goes through it.
 *
 * The page is asked from the network first, so a new version is seen at once; with no network, or a very
 * slow one, the copy answers. The files of the build have a hash in their names and come from the copy.
 */
const PAGE = new URL(self.registration.scope).pathname;
const COPY = `terminal ${PAGE}`;
/** How long a slow network may think before the copy is shown. */
const PATIENCE = 4000; // ms

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/**
 * Keeps the page and the files it is made of. What was there before goes only when all of the new is here:
 * a connection lost on the way leaves the old copy whole.
 */
async function keep(files) {
  const copy = await caches.open(COPY);
  const had = (await copy.keys()).map((request) => new URL(request.url).pathname);
  await copy.addAll(files.filter((file) => !had.includes(file)));
  await copy.add(new Request(PAGE, { cache: "no-cache" }));
  const old = had.filter((file) => file !== PAGE && !files.includes(file));
  await Promise.all(old.map((file) => copy.delete(file)));
}

self.addEventListener("message", (event) => event.waitUntil(keep(event.data).catch(() => {})));

const kept = async (what) => (await caches.open(COPY)).match(what, { ignoreVary: true });

async function page(request) {
  const fresh = fetch(request);
  const late = new Promise((done) => setTimeout(done, PATIENCE)).then(() => kept(PAGE));
  try {
    return (await Promise.race([fresh, late])) ?? (await fresh);
  } catch {
    return (await kept(PAGE)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== self.location.origin) return;
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (pathname.startsWith("/_astro/"))
    event.respondWith(kept(pathname).then((file) => file ?? fetch(request)));
});
