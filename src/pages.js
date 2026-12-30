import { basename, extname, relative, resolve, sep } from "node:path";

import { EmptyPdfError } from "./errors.js";

const IMAGE_IMPORT = /(?:require\(\s*|from\s+)["']((?:\.{1,2}|@site)\/[^"']+\.(?:png|jpe?g|gif|webp))["']/gi;

/** The pages of a PDF as { permalink, source }: the docs under pdf.path, in sidebar order. */
export function pagesOfPdf(pdf, docsPlugins, siteDir) {
  const pages = [];

  for (const { loadedVersions } of Object.values(docsPlugins)) {
    const latest = loadedVersions.find((version) => version.isLast);
    // pdf.path names a folder of the unreleased docs; every version and locale has that same folder.
    const unreleased = loadedVersions.find((version) => version.versionName === "current") ?? latest;
    const folder = relative(unreleased.contentPath, resolve(siteDir, pdf.path)).split(sep).join("/");

    for (const doc of docsInSidebarOrder(latest)) {
      // "" is the whole docs folder. A folder outside it starts with "..", which no doc has.
      const inFolder = folder === "" || `${doc.sourceDirName}/`.startsWith(`${folder}/`);

      if (inFolder && !doc.unlisted) pages.push({ permalink: doc.permalink, source: doc.source });
    }
  }
  if (pages.length === 0) throw new EmptyPdfError(`pdf "${pdf.name}": no sidebar page under ${pdf.path}`);
  return pages;
}

/** Image files a page imports, by file name without extension. */
export function importedImages(markdown) {
  const images = {};

  for (const [, path] of markdown.matchAll(IMAGE_IMPORT)) {
    images[basename(path, extname(path))] = path;
  }
  return images;
}

/** Each doc of a version once, even when several sidebar entries name it. */
function docsInSidebarOrder({ docs, sidebars }) {
  const byId = new Map(docs.map((doc) => [doc.id, doc]));
  const ids = new Set();

  for (const items of Object.values(sidebars)) {
    collectDocIds(items, ids);
  }
  return [...ids].map((id) => byId.get(id)).filter(Boolean);
}

function collectDocIds(items, ids) {
  for (const item of items) {
    if (item.type === "doc" || item.type === "ref") {
      ids.add(item.id);
    } else if (item.type === "category") {
      // The page of a category comes before the pages inside it.
      if (item.link?.type === "doc") ids.add(item.link.id);
      collectDocIds(item.items, ids);
    }
  }
}
