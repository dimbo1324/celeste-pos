/**
 * The files of the build among everything a page has loaded, once each: what a copy of the page needs
 * to open without a network (src/scripts/keep.ts). Their names carry a hash, so the same name is
 * always the same file.
 */
export function builtFiles(loaded: readonly string[], origin: string): string[] {
  const paths = loaded
    .map((url) => new URL(url, origin))
    .filter((url) => url.origin === origin && url.pathname.startsWith("/_astro/"))
    .map((url) => url.pathname);
  return [...new Set(paths)].sort();
}
