import { Joi } from "@docusaurus/utils-validation";

import { PARTS } from "./layout.js";

const DOWNLOAD_PAGE = { path: "/downloads", title: "Downloads", description: "", label: "Download PDF" };
// {title} or {name} is required: both are unique, so they keep one PDF from overwriting another.
const FILE_NAME = /^(?=.*\{(?:title|name)\})(?:[^{}]|\{(?:site|title|name|locale|date)\})+$/;

// Accepted both for all the PDFs and for one of them.
const partsAndCss = { css: Joi.string() };
for (const name of PARTS) {
  partsAndCss[name] = Joi.alternatives(Joi.function(), Joi.valid(false));
}

const pdf = Joi.object({
  name: Joi.string()
    .pattern(/^[\w-]+$/)
    .required(),
  title: Joi.string().required(),
  path: Joi.string().required(),
  description: Joi.string().allow("").default(""),
  data: Joi.object().default({}),
  ...partsAndCss,
});

const downloadPage = Joi.object({
  path: Joi.string().allow("").default(DOWNLOAD_PAGE.path),
  title: Joi.string().allow("").default(DOWNLOAD_PAGE.title),
  description: Joi.string().allow("").default(DOWNLOAD_PAGE.description),
  label: Joi.string().allow("").default(DOWNLOAD_PAGE.label),
});

export const schema = Joi.object({
  id: Joi.string(),
  pdfs: Joi.array().items(pdf).min(1).unique("name").unique("title").required(),
  ...partsAndCss,
  enabled: Joi.boolean().default(true),
  outDir: Joi.string().default("pdf"),
  fileName: Joi.string().pattern(FILE_NAME).default("{site} {title}"),
  chromePath: Joi.string(),
  chromeArgs: Joi.array().items(Joi.string()).default([]),
  downloadPage: Joi.alternatives(Joi.valid(false), downloadPage).default(DOWNLOAD_PAGE),
});
