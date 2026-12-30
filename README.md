<div align="center">
<h1><b>docusaurus-plugin-pdf-export</b></h1>
<i>~ One PDF per docs folder, built with your site ~</i>

   <p align="center">
      <a href="https://www.npmjs.com/package/@stafloker/docusaurus-plugin-pdf-export">npm</a> ·
      <a href="https://github.com/StafLoker/docusaurus-plugin-pdf-export/releases">Releases</a>
   </p>
</div>

<div align="center">
   <a href="https://github.com/StafLoker/docusaurus-plugin-pdf-export/releases"><img src="https://img.shields.io/github/release-pre/StafLoker/docusaurus-plugin-pdf-export.svg?style=flat" alt="latest version"/></a>
   <a href="https://github.com/StafLoker/docusaurus-plugin-pdf-export/blob/main/LICENSE"><img src="https://img.shields.io/github/license/StafLoker/docusaurus-plugin-pdf-export.svg?style=flat" alt="license"/></a>
</div>

A Docusaurus plugin for sites whose readers also need the documentation offline. `docusaurus build` prints each configured docs folder as a PDF with your own cover pages, and adds a page to download them. Needs Docusaurus 3.10.2 or later.

# Features

- One PDF per folder, pages in sidebar order, links between them kept; links to other pages lead to the website. Pages that are `unlisted` or in no sidebar are left out.
- Cover, document information, contents, running header and page numbers, back cover with contacts.
- Tabs and `<details>` printed open (of `<Tabs lazy>`, only the selected tab), Mermaid diagrams, full resolution images with `plugin-ideal-image`.
- Download page at `/downloads`.
- Brings its own headless Chrome, downloaded on the first build: nothing to install on a laptop.
- Latest docs version only; each locale gets its own PDFs. They exist after `build`, not with `start`.

# Installation

```bash
pnpm add @stafloker/docusaurus-plugin-pdf-export
```

Needs Node 22.12 or later. The first `build` downloads a pinned headless Chrome into `node_modules/.cache/pdf-export`; cache that folder in your pipeline.

If Chrome does not start, see [Troubleshooting](#troubleshooting).

# Usage

```js
// docusaurus.config.js
export default {
  plugins: [
    [
      "@stafloker/docusaurus-plugin-pdf-export",
      {
        pdfs: [{ name: "guide", title: "User Guide", path: "docs/guide", description: "Write and find notes." }],
        cover: ({ title, escape }) => `<h1>${escape(title)}</h1>`,
        footer: ({ title }) => ({ left: title, right: "{page} / {pages}" }),
      },
    ],
  ],
  themeConfig: {
    navbar: { items: [{ to: "/downloads", label: "Downloads", position: "left" }] },
  },
};
```

```bash
pnpm build   # writes build/pdf/<site title> User Guide.pdf
```

To publish the site and its PDFs to GitHub Pages, copy [this workflow](examples/github-cd/deploy.yml) and follow the steps at its top.

The plugin has no design of its own: with no parts, a PDF holds only the pages of the docs, each on a new sheet. Content with `className="no-print"` stays on the web and is left out of the PDF.

# Parts

Each part is a function written by the site; it may be `async`. A part that is missing or `false` is not printed.

| Part               | Returns                                                                      |
| ------------------ | ---------------------------------------------------------------------------- |
| `cover`            | HTML of the first sheet                                                      |
| `documentInfo`     | HTML of the second sheet                                                     |
| `contents`         | HTML of the table of contents                                                |
| `backCover`        | HTML of the last sheet                                                       |
| `header`, `footer` | `{ left, center, right }` texts; `{page}` and `{pages}` are the page numbers |

A part receives `name`, `title`, `description`, `data`, `chapters` (`anchor`, `title`, `html`), `site` (`title`, `url`, `locale`), `escape(text)` and `asset(path)`, an image of the site as a data URL.

`css` styles the book. The sheets have the classes `pdf-cover`, `pdf-document-info`, `pdf-contents`, `pdf-chapter` and `pdf-back-cover`. Header and footer are styled with `@page interior`.

A part set in an entry of `pdfs` replaces the general one for that PDF; its `css` is added after the general one. TypeScript types of the parts and options come with the package (`PdfParts`, `PdfContext`).

# Templates

Ready-made parts to copy into a site and edit. The plugin does not use them by itself.

| Template                   | Parts       |
| -------------------------- | ----------- |
| [`basic`](templates/basic) | All of them |

```bash
cp -r node_modules/@stafloker/docusaurus-plugin-pdf-export/templates/basic pdf
```

```js
// docusaurus.config.js
import basic from "./pdf/index.js";

// options of the plugin; false drops one part of the template
{ pdfs, ...basic(), backCover: false }
```

Company data, logos and texts are in `pdf/settings.js`; every one is optional, and what is not set is not printed. What differs for one PDF goes in the call, such as `basic({ company: { name: "Acme" } })`. `productVersion` adds the version of the product to the cover and the document information; empty, neither shows it. To use the template without copying it, import `@stafloker/docusaurus-plugin-pdf-export/templates/basic/index.js`.

# Configuration

| Option         | Default                           | Meaning                                                                                                                                           |
| -------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pdfs`         | required                          | `name` (identifier), `title`, `path` (folder from the site root), `description`, `data` for the parts, own parts and `css`                        |
| `enabled`      | `true`                            | `false` skips printing; the download links then lead nowhere                                                                                      |
| `outDir`       | `pdf`                             | Folder of the PDFs inside the build                                                                                                               |
| `fileName`     | `{site} {title}`                  | Name of each file, without `.pdf`. Takes `{site}`, `{title}`, `{name}`, `{locale}` and `{date}` (`2026-12-30`); `{title}` or `{name}` is required |
| `chromePath`   | `CHROME`, else the downloaded one | Browser executable                                                                                                                                |
| `chromeArgs`   | `[]`                              | Extra arguments for the browser, such as `--no-sandbox` where the host blocks its sandbox; as root it is already off                              |
| `downloadPage` | `/downloads`                      | `path`, `title`, `description`, `label`, or `false`                                                                                               |

# Own download page

```js
import { usePdfExports } from "@stafloker/docusaurus-plugin-pdf-export/client";
```

It returns `name`, `title`, `description` and `href` of each PDF; pass the plugin `id` if you set one. Set `downloadPage: false` to drop the bundled page.

# Troubleshooting

## Chrome does not start on Linux

The download brings the browser but not the system libraries it uses, such as `libnss3`. A minimal Docker image usually lacks them. Install the ones listed in [Puppeteer's troubleshooting guide](https://pptr.dev/troubleshooting).

## Use a browser you installed

To print with your own browser instead of the downloaded one, set the environment variable `CHROME`, or the option `chromePath`, to its executable:

```bash
CHROME=/usr/bin/chromium pnpm build
```

# Development

Needs Node 22.12 or later and [pnpm](https://pnpm.io).

```bash
pnpm install         # dependencies of the plugin
make test            # unit tests, without a browser
make lint            # style, needs oml installed
make format          # formats the code
make format-check    # fails if the code is not formatted
```

CI checks the format and runs the tests on pushes and pull requests to `main`, `dev` and `release/**`. No test starts a browser: after a change to the printing or the templates, build a site with the plugin and read its PDF.

A tag `vX.Y.Z` that matches the version in `package.json` runs the tests, publishes to npm and GitHub Packages, and creates a release with the notes of the [changelog](CHANGELOG.md).

Branch, commit and release rules: [CONTRIBUTING.md](CONTRIBUTING.md).

# Dependencies

| Name                                                                                                                  | Licence    | Use                                   |
| --------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------- |
| [@puppeteer/browsers](https://pptr.dev/browsers-api)                                                                  | Apache-2.0 | Downloads and starts headless Chrome  |
| [@docusaurus/utils](https://github.com/facebook/docusaurus/tree/main/packages/docusaurus-utils)                       | MIT        | URLs and site paths                   |
| [@docusaurus/utils-validation](https://github.com/facebook/docusaurus/tree/main/packages/docusaurus-utils-validation) | MIT        | Checks the plugin options             |
| [oxfmt](https://oxc.rs)                                                                                               | MIT        | Formats the code, only in development |

Versions: [`package.json`](package.json).

# License

[MIT](LICENSE)
