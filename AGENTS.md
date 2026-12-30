# AGENTS.md

Guidance for AI agents working in this repo: how docusaurus-plugin-pdf-export is built and how to change it. What it is for: `README.md` and `PRODUCT.md`. Branches and commits: `CONTRIBUTING.md`.

## Project

A Docusaurus plugin that prints one PDF per docs folder after `docusaurus build`, with a headless Chrome driven over the DevTools protocol. Plain ES modules, no build step, pnpm, Node 22.12 or later, Docusaurus 3.10.2 or later.

## Where to read more

| File              | Read it                                         |
| ----------------- | ----------------------------------------------- |
| `CONTRIBUTING.md` | Before a commit or a pull request               |
| `PRODUCT.md`      | Before any decision the user of the plugin sees |

## Commands

```sh
pnpm install        # dependencies
make test           # unit tests, without a browser
make lint           # oml, the old-man style linter (installed apart)
make format         # oxfmt
```

## Before you finish

`make format-check lint test`. A change to anything under `src/print/`, the theme or the templates also needs a Docusaurus site built with the plugin and a look at its PDF: the unit tests start no browser.

## Code map

- `src/index.js`: the plugin and its lifecycle hooks. `options.js`, `pages.js` (which docs, in which order), `layout.js` (parts to HTML and CSS).
- `src/print/`: everything that needs the browser. `in-page.js` runs inside the page.
- `src/index.d.ts`, `src/client.d.ts`: the public types, kept by hand with the code.
- `templates/basic/`: parts a site copies or imports. The plugin never uses them by itself.

## Non-obvious decisions

- The functions of `in-page.js` are sent to Chrome as source text: each can use nothing outside its own body.
- The Chrome build is pinned in `chrome.js`, so a laptop and a pipeline print the same PDF.
- The sandbox is turned off only for root; elsewhere the user asks for it with `chromeArgs`.
- A missing diagram warns instead of failing: its count comes from a regex over Markdown, which can be wrong.

## Releases and versions

The version is in `package.json`. A tag `vX.Y.Z` runs `release.yml`. See `CONTRIBUTING.md`.
