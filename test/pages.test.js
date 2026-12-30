import assert from "node:assert/strict";
import { test } from "node:test";

import { EmptyPdfError } from "../src/errors.js";
import { importedImages, pagesOfPdf } from "../src/pages.js";

// The docs of a site with a released version, translated to French: no source is under docs/.
const SIDEBAR = [
  { type: "category", link: { type: "doc", id: "app/intro" }, items: [{ type: "doc", id: "app/second" }] },
  { type: "link", href: "https://example.com" },
  { type: "doc", id: "app/third" },
  { type: "doc", id: "other/page" },
  { type: "doc", id: "app/hidden" },
];
const IDS = ["app/second", "app/third", "app/intro", "app/hidden", "app/not-in-sidebar", "other/page"];

const released = {
  versionName: "1.0",
  isLast: true,
  contentPath: "/site/versioned_docs/version-1.0",
  sidebars: { main: SIDEBAR },
  docs: IDS.map((id) => ({
    id,
    permalink: `/docs/${id}`,
    source: `@site/i18n/fr/${id}.md`,
    sourceDirName: "app",
    unlisted: id === "app/hidden",
  })),
};
released.docs.find((doc) => doc.id === "other/page").sourceDirName = "other";

const unreleased = { versionName: "current", contentPath: "/site/docs" };
const docsPlugins = { default: { loadedVersions: [unreleased, released] } };

test("takes the listed pages of the folder in sidebar order", () => {
  const pages = pagesOfPdf({ name: "app", path: "docs/app/" }, docsPlugins, "/site");

  assert.deepEqual(
    pages.map((page) => page.permalink),
    ["/docs/app/intro", "/docs/app/second", "/docs/app/third"],
  );
});

test("fails on a folder without pages", () => {
  assert.throws(() => pagesOfPdf({ name: "none", path: "docs/none" }, docsPlugins, "/site"), EmptyPdfError);
});

test("fails on a folder outside the docs", () => {
  assert.throws(() => pagesOfPdf({ name: "blog", path: "blog" }, docsPlugins, "/site"), EmptyPdfError);
});

test("finds the images a page imports", () => {
  const markdown = `<Img img={require('./shot.png')} />\nimport logo from "@site/static/logo.jpg";`;

  assert.deepEqual(importedImages(markdown), { shot: "./shot.png", logo: "@site/static/logo.jpg" });
});
