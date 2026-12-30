import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

import { MIME } from "./files.js";

/** Serves a built site under its base URL, on a free local port. */
export function serveSite(siteDir, baseUrl) {
  const root = resolve(siteDir);
  const server = createServer((request, response) => {
    try {
      const file = fileOfUrl(root, baseUrl, request.url);

      if (file) {
        response.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream", "cache-control": "max-age=3600" });
        response.end(readFileSync(file));
      } else {
        response.writeHead(404).end();
      }
    } catch (error) {
      // A URL that does not decode names no file; anything else must not end the build either.
      console.warn(`[pdf-export] ${request.url}: ${error.message}`);
      response.writeHead(error instanceof URIError ? 404 : 500).end();
    }
  });
  return new Promise((listening) => server.listen(0, "127.0.0.1", () => listening(server)));
}

/** The file under root that a URL names, or undefined. */
function fileOfUrl(root, baseUrl, url) {
  const path = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const target = join(root, path.startsWith(baseUrl) ? path.slice(baseUrl.length) : path);
  const candidates = [target, join(target, "index.html"), `${target}.html`];

  // Never a file outside root, such as one of a sibling folder.
  return candidates.find((file) => file.startsWith(root + sep) && existsSync(file) && statSync(file).isFile());
}
