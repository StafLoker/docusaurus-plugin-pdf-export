import { join } from "node:path";

import { normalizeUrl } from "@docusaurus/utils";

import { OptionsError } from "./errors.js";
import { schema } from "./options.js";
import { pagesOfPdf } from "./pages.js";
import { printPdfs } from "./print/print.js";

export default function pdfExport({ siteDir, siteConfig, i18n }, options) {
  // The day in UTC, the same on a laptop and in a pipeline.
  const date = new Date().toISOString().slice(0, 10);
  const pdfs = withFileNames(options, { site: siteConfig.title, locale: i18n.currentLocale, date });
  // Each PDF with its pages: filled by allContentLoaded, read by postBuild.
  let printable = [];

  return {
    name: "docusaurus-plugin-pdf-export",

    getThemePath: () => "./theme",

    async contentLoaded({ actions }) {
      const links = pdfs.map(({ name, title, description, fileName }) => {
        const href = encodeURI(normalizeUrl([siteConfig.baseUrl, options.outDir, fileName]));

        return { name, title, description, href };
      });

      actions.setGlobalData({ pdfs: links });
      if (options.downloadPage) {
        const { path, ...texts } = options.downloadPage;
        const data = await actions.createData("downloads.json", JSON.stringify({ ...texts, id: options.id }));

        actions.addRoute({ path: normalizeUrl([siteConfig.baseUrl, path]), component: "@theme/PdfDownloads", modules: { data }, exact: true });
      }
    },

    async allContentLoaded({ allContent }) {
      const docsPlugins = allContent["docusaurus-plugin-content-docs"];

      printable = pdfs.map((pdf) => ({ ...pdf, pages: pagesOfPdf(pdf, docsPlugins, siteDir) }));
    },

    async postBuild({ outDir, baseUrl, i18n }) {
      if (options.enabled) {
        await printPdfs({
          pdfs: printable,
          site: { title: siteConfig.title, url: siteConfig.url, locale: i18n.currentLocale },
          siteDir,
          siteOutDir: outDir,
          baseUrl,
          outDir: join(outDir, options.outDir),
          parts: options,
          chromePath: options.chromePath,
          chromeArgs: options.chromeArgs,
        });
      }
    },
  };
}

/** Fills the {placeholders} of the template with the values of the same name. Spaces stay, what would break a path or a URL does not. */
export function pdfFileName(template, values) {
  const filled = template.replace(/\{(\w+)\}/g, (_, key) => values[key]);
  const safe = filled.replace(/[\\/:*?"<>|#%]+/g, "-");

  return `${safe.replace(/\s+/g, " ").trim()}.pdf`;
}

// oml-ignore: one-line-function -- Docusaurus calls it by this name
export function validateOptions({ options, validate }) {
  return validate(schema, options);
}

function withFileNames(options, build) {
  const pdfs = options.pdfs.map((pdf) => ({ ...pdf, fileName: pdfFileName(options.fileName, { ...build, title: pdf.title, name: pdf.name }) }));
  // Compared without case, as the file systems of macOS and Windows do.
  const distinct = new Set(pdfs.map(({ fileName }) => fileName.toLowerCase()));

  if (distinct.size < pdfs.length) {
    throw new OptionsError(`two pdfs get the same file name: ${pdfs.map(({ fileName }) => fileName).join(", ")}`);
  }
  return pdfs;
}
