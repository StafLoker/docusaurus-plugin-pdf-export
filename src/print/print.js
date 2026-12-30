import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { aliasedSitePathToRelativePath } from "@docusaurus/utils";

import { layoutBook } from "../layout.js";
import { importedImages } from "../pages.js";
import { browserPath, Tab, waitFor } from "./chrome.js";
import { dataUrl, escapeHtml } from "./files.js";
import { composeBook, extractArticle, renderedSize } from "./in-page.js";
import { serveSite } from "./server.js";

// Consecutive polls with the same size before a page counts as rendered.
const STABLE_POLLS = 10;
// The same while a diagram of the source is not on the page: it may be slow, or never be shown.
const PATIENT_POLLS = 100;
const MERMAID_FENCE = /^\s*(?:```|~~~)mermaid/gm;
// Links and pages are compared without it, whatever trailingSlash the site sets.
const TRAILING_SLASH = /\/$/;

/** Writes one PDF per entry of pdfs from a built site into outDir. */
export async function printPdfs({ pdfs, site, siteDir, siteOutDir, baseUrl, outDir, parts, chromePath, chromeArgs }) {
  const profile = mkdtempSync(join(tmpdir(), "pdf-export-"));
  let server;
  let tab;

  try {
    server = await serveSite(siteOutDir, baseUrl);
    const executable = await browserPath({ chromePath, cacheDir: join(siteDir, "node_modules/.cache/pdf-export") });
    tab = await Tab.open({ executable, profile, args: chromeArgs });
    mkdirSync(outDir, { recursive: true });
    // What every PDF of this build shares.
    const build = { tab, site, siteDir, siteOutDir, origin: `http://127.0.0.1:${server.address().port}` };

    for (const pdf of pdfs) {
      const file = join(outDir, pdf.fileName);
      // A part of one PDF replaces the general one; its css is added to the general one.
      const css = [parts.css, pdf.css].filter(Boolean).join("\n");

      writeFileSync(file, await printPdf(build, pdf, { ...parts, ...pdf, css }));
      console.log(`[pdf-export] ${file}: ${pdf.pages.length} pages of docs`);
    }
  } finally {
    await tab?.close();
    server?.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function printPdf(build, pdf, parts) {
  const { tab, site, siteDir } = build;
  const { name, title, description, data } = pdf;
  const chapters = await readChapters(build, pdf.pages);
  const asset = (path) => dataUrl(resolve(siteDir, path));
  const book = await layoutBook(parts, { name, title, description, data, chapters, site, escape: escapeHtml, asset });

  // The book replaces the body of a page of the site, to keep its styles and fonts.
  await openPage(build, pdf.pages[0].permalink, 0);
  const broken = await tab.run(composeBook, { documentTitle: `${site.title} · ${title}`, ...book });
  if (broken.length > 0) console.warn(`[pdf-export] pdf "${name}": images that do not load: ${broken.join(", ")}`);
  // Page size, margins, header and footer come from the @page rules.
  const printed = await tab.send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true });
  return Buffer.from(printed.data, "base64");
}

/** The content of every page of a PDF, ready to be laid out. */
async function readChapters(build, pages) {
  const { tab, site, siteDir, siteOutDir } = build;
  // The plugin ideal-image writes this folder: only then are there downscaled copies to replace.
  const hasIdealImages = existsSync(join(siteOutDir, "assets/ideal-img"));
  const anchors = {};
  const chapters = [];

  pages.forEach(({ permalink }, i) => {
    anchors[permalink.replace(TRAILING_SLASH, "")] = `page-${i + 1}`;
  });
  for (const { permalink, source } of pages) {
    const file = join(siteDir, aliasedSitePathToRelativePath(source));
    const markdown = readFileSync(file, "utf8");
    const images = hasIdealImages ? originalImages(markdown, file, siteDir) : {};
    const anchor = anchors[permalink.replace(TRAILING_SLASH, "")];

    await openPage(build, permalink, [...markdown.matchAll(MERMAID_FENCE)].length);
    chapters.push(await tab.run(extractArticle, { anchor, anchors, images, siteUrl: site.url }));
  }
  return chapters;
}

/** Opens a page of the built site and waits until it stops changing. */
async function openPage({ tab, origin }, permalink, diagrams) {
  let size = 0;
  let stable = 0;
  let missing = 0;

  await tab.send("Page.navigate", { url: `${origin}${permalink}?docusaurus-theme=light` });
  await waitFor(permalink, async () => {
    const current = await tab.run(renderedSize, { path: permalink, diagrams });

    stable = current.size > 0 && current.size === size ? stable + 1 : 0;
    ({ size, missing } = current);
    return stable >= (missing ? PATIENT_POLLS : STABLE_POLLS);
  });
  if (missing) console.warn(`[pdf-export] ${permalink}: ${missing} diagrams of its source are not on the page`);
}

/** The images a page imports, in full size, as data URLs by name. */
function originalImages(markdown, file, siteDir) {
  const images = {};

  for (const [name, path] of Object.entries(importedImages(markdown))) {
    const image = path.startsWith("@site/") ? join(siteDir, aliasedSitePathToRelativePath(path)) : resolve(dirname(file), path);

    // An import shown in a code sample names no file.
    if (existsSync(image)) images[name] = dataUrl(image);
  }
  return images;
}
