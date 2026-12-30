import { existsSync, readFileSync } from "node:fs";
import { extname } from "node:path";

import { AssetError } from "../errors.js";

export const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** An image file as a data URL, so that a book needs nothing outside itself. */
export function dataUrl(file) {
  const type = MIME[extname(file).toLowerCase()];

  if (!type?.startsWith("image/") || !existsSync(file)) throw new AssetError(`no image of a known type at ${file}`);
  return `data:${type};base64,${readFileSync(file, "base64")}`;
}
