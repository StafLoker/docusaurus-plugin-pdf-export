import assert from "node:assert/strict";
import { test } from "node:test";

import { PartError } from "../src/errors.js";
import { dataUrl, escapeHtml } from "../src/print/files.js";
import { layoutBook } from "../src/layout.js";
import { pdfFileName } from "../src/index.js";
import { schema } from "../src/options.js";
import basic from "../templates/basic/index.js";

const book = {
  name: "app",
  title: "App",
  chapters: [{ anchor: "-a", title: "A & B", html: "<h1>A</h1>" }],
  site: { title: "<Acme>", locale: "en" },
  escape: escapeHtml,
};

test("prints only the pages of the docs when the site gives no part", async () => {
  const { html, css } = await layoutBook({ cover: false }, book);

  assert.equal(html, '<section id="-a" class="pdf-chapter"><h1>A</h1></section>');
  assert.doesNotMatch(css, /content:/);
});

test("turns the page placeholders of a footer into counters", async () => {
  const { css } = await layoutBook({ footer: () => ({ left: "", right: "Page {page} of {pages}" }) }, book);

  assert.match(css, /@bottom-right \{ content: "Page " counter\(page\) " of " counter\(pages\); \}/);
  assert.doesNotMatch(css, /@bottom-left/);
});

test("rejects a part that returns the wrong type", async () => {
  await assert.rejects(layoutBook({ cover: () => undefined }, book), PartError);
  await assert.rejects(layoutBook({ header: () => "text" }, book), PartError);
  await assert.rejects(layoutBook({ footer: () => ({ centre: "x" }) }, book), PartError);
});

test("the basic template escapes the texts it prints", async () => {
  const { html, css } = await layoutBook(basic({ company: { name: "Acme" }, documentType: "Manual" }), book);

  assert.match(html, /pdf-cover.*pdf-document-info.*pdf-contents.*pdf-chapter.*pdf-back-cover/s);
  assert.match(html, /A &#38; B/);
  // The title is raw in the CSS, where it is a quoted string, and escaped in the HTML.
  assert.doesNotMatch(html, /<Acme>|<img/);
  assert.doesNotMatch(`${html}${css}`, /undefined/);
});

test("the basic template prints nothing of a field the site does not set", async () => {
  const { html, css } = await layoutBook(basic(), book);

  assert.match(html, /pdf-cover.*pdf-document-info.*pdf-contents.*pdf-chapter/s);
  assert.doesNotMatch(html, /pdf-back-cover|class="kind"|©|<p[^>]*><\/p>/);
  assert.doesNotMatch(css, /©|undefined/);
  assert.match(css, /@top-right \{ content: " "; \}/);
  assert.match(css, /@bottom-left \{ content: " "; \}/);
});

test("the back cover is printed with any one of its fields", async () => {
  for (const own of [{ tagline: "x" }, { company: { name: "x" } }, { company: { email: "x" } }, { company: { hours: "x" } }]) {
    const { html } = await layoutBook(basic(own), book);

    assert.match(html, /pdf-back-cover/);
    assert.doesNotMatch(html, /<p[^>]*><\/p>|<footer><\/footer>/);
  }
});

test("waits for a part that reads its content, and names it when its image is missing", async () => {
  const { html } = await layoutBook({ cover: async () => "late" }, book);

  assert.match(html, />late</);
  await assert.rejects(layoutBook({ cover: () => dataUrl("/nowhere.png") }, book), /app.*cover.*nowhere/);
});

test("fills the file name template, without what would break a path or a URL", () => {
  const values = { site: "Selfhosted Linux Docs", title: "Homelab Setup" };

  assert.equal(pdfFileName("{title} Manual", values), "Homelab Setup Manual.pdf");
  assert.equal(pdfFileName("{name}-{locale}-{date}", { name: "homelab", locale: "es", date: "2026-12-30" }), "homelab-es-2026-12-30.pdf");
  assert.equal(pdfFileName("{title}", { title: "CI/CD: #1?" }), "CI-CD- -1-.pdf");
  assert.equal(escapeHtml(`<a href='x'>"&`), "&#60;a href=&#39;x&#39;&#62;&#34;&#38;");
});

test("accepts the known placeholders of a file name, with one that tells the PDFs apart", () => {
  const errorOf = (fileName) => schema.validate({ pdfs: [{ name: "app", title: "App", path: "docs" }], fileName }).error;

  assert.equal(errorOf("{site} {name} {locale} {date}"), undefined);
  assert.ok(errorOf("{site} {date}"));
  assert.ok(errorOf("{title} {version}"));
});

test("prints the product version only when the template gets one", async () => {
  const versioned = await layoutBook(basic({ productVersion: "<2.3>" }), book);
  const plain = await layoutBook(basic(), book);

  assert.equal(versioned.html.match(/&#60;2\.3&#62;/g).length, 2);
  assert.doesNotMatch(plain.html, /Version/);
});
