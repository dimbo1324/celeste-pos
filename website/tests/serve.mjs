// Serves the built site in dist/ the way a static host does, for the end-to-end tests:
// "/ru/" is dist/ru/index.html, an unknown address gets dist/404.html with status 404, and the
// headers of dist/_headers (from public/_headers) apply, as on Cloudflare Pages.
// node tests/serve.mjs [port]
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve("dist");
const port = Number(process.argv[2] ?? 4400);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream",
};

/** The rules of `_headers`: a path pattern (`*` for any run of characters) and its headers. */
function readRules() {
  const file = join(root, "_headers");
  if (!existsSync(file)) return [];
  const rules = [];
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      const pattern = line
        .trim()
        .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*");
      rules.push({ match: new RegExp(`^${pattern}$`), headers: {} });
    } else if (rules.length) {
      const at = line.indexOf(":");
      rules.at(-1).headers[line.slice(0, at).trim()] = line.slice(at + 1).trim();
    }
  }
  return rules;
}
const rules = readRules();
const headersFor = (path) =>
  Object.assign({}, ...rules.filter((r) => r.match.test(path)).map((r) => r.headers));

function fileFor(url) {
  const path = decodeURIComponent(new URL(url, "http://x").pathname);
  if (path === "/_headers") return null; // the host reads it, it never serves it
  const target = normalize(join(root, path));
  if (!target.startsWith(root)) return null; // no way out of dist/
  if (existsSync(target) && statSync(target).isFile()) return target;
  const index = join(target, "index.html");
  return existsSync(index) ? index : null;
}

createServer((req, res) => {
  const file = fileFor(req.url ?? "/");
  const found = file ?? join(root, "404.html");
  res.writeHead(file ? 200 : 404, {
    ...headersFor(new URL(req.url ?? "/", "http://x").pathname),
    "Content-Type": TYPES[extname(found)] ?? "application/octet-stream",
  });
  createReadStream(found).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`serving dist on http://127.0.0.1:${port}/`));
