// Every function here runs inside the browser: it is sent as source text, so it can use nothing outside its body.

/** Size of the article once it has nothing left to load (0 before that) and how many diagrams it lacks. */
export function renderedSize({ path, diagrams }) {
  const article = document.querySelector(".theme-doc-markdown");
  // A lazy image in a closed <details> or an inactive tab would never load.
  article?.querySelectorAll("img").forEach((image) => {
    image.loading = "eager";
  });
  const ready =
    location.pathname === encodeURI(path) &&
    document.readyState === "complete" &&
    article !== null &&
    [...article.querySelectorAll("img")].every((image) => image.complete);

  return ready
    ? { size: article.innerHTML.length, missing: Math.max(diagrams - article.querySelectorAll(".docusaurus-mermaid-container svg").length, 0) }
    : { size: 0, missing: diagrams };
}

/** The article of the page, made ready for paper, as { anchor, title, html }. */
export function extractArticle({ anchor, anchors, images, siteUrl }) {
  const article = document.querySelector(".theme-doc-markdown").cloneNode(true);

  // Paper has no clicks: every tab and every collapsed block is printed open.
  function openTabs() {
    article.querySelectorAll(".tabs-container").forEach((tabs) => {
      const list = tabs.querySelector('[role="tablist"]');
      const labels = [...list.children].map((tab) => tab.textContent);
      const selected = list.querySelector('[aria-selected="true"]')?.textContent;
      const panels = tabs.querySelectorAll(':scope > div > [role="tabpanel"]');

      list.remove();
      panels.forEach((panel, i) => {
        const label = document.createElement("p");

        label.innerHTML = "<strong></strong>";
        // <Tabs lazy> renders the selected panel only.
        label.firstChild.textContent = panels.length === labels.length ? labels[i] : selected;
        panel.removeAttribute("hidden");
        panel.prepend(label);
      });
    });
  }

  function openDetails() {
    article.querySelectorAll("details").forEach((details) => {
      details.open = true;
      // Only the collapsible box: the styles deeper down colour the code.
      details.querySelectorAll(":scope > div[style]").forEach((box) => box.removeAttribute("style"));
    });
  }

  function cleanImages() {
    article.querySelectorAll("img").forEach((image) => {
      // Ideal image serves downscaled copies named name.hash.width.ext: take the source file instead.
      const ideal = image.getAttribute("src").match(/\/ideal-img\/(.+)\.[^.]+\.\d+\.[a-z]+$/);
      const original = ideal && images[decodeURIComponent(ideal[1])];

      if (original) image.src = original;
      ["srcset", "sizes", "loading", "width", "height", "style"].forEach((name) => image.removeAttribute(name));
    });
  }

  // All pages end up in one document: their ids must not collide.
  function prefixIds() {
    article.querySelectorAll("[id]:not(svg, svg *)").forEach((node) => {
      node.id = `${anchor}--${node.id}`;
    });
    // Mermaid scopes its styles by the id of the drawing.
    article.querySelectorAll("svg[id]").forEach((svg) => {
      svg.outerHTML = svg.outerHTML.replaceAll(svg.id, `${anchor}-${svg.id}`);
    });
  }

  // A link to a page of this PDF jumps inside it; a link to another page of the site leads to the website.
  function rewriteLinks() {
    article.querySelectorAll("a[href]").forEach((link) => {
      const url = new URL(link.getAttribute("href"), location.href);
      const target = anchors[decodeURIComponent(url.pathname).replace(/\/$/, "")];

      if (url.origin === location.origin) {
        const hash = url.hash && `--${decodeURIComponent(url.hash.slice(1))}`;
        const website = new URL(`${url.pathname}${url.search}${url.hash}`, siteUrl).href;

        link.setAttribute("href", target ? `#${target}${hash}` : website);
      }
    });
  }

  openTabs();
  openDetails();
  article.querySelectorAll(".hash-link, button, .no-print").forEach((node) => node.remove());
  cleanImages();
  prefixIds();
  rewriteLinks();
  return { anchor, title: article.querySelector("h1")?.textContent ?? document.title, html: article.innerHTML };
}

export async function composeBook({ documentTitle, html, css }) {
  const style = document.createElement("style");

  document.documentElement.dataset.theme = "light";
  document.title = documentTitle;
  document.body.innerHTML = `<main class="markdown">${html}</main>`;
  // Only what makes web content fit on paper: the look belongs to the parts, whose rules come after and win.
  // The clearing boxes of .markdown are outside any named page: each would take a blank sheet of its own.
  style.textContent = `
    body { background: #fff; }
    main.markdown::before, main.markdown::after { content: none; }
    main img, main .docusaurus-mermaid-container svg { max-width: 100% !important; max-height: 120mm; }
    pre, pre code { white-space: pre-wrap !important; overflow-wrap: anywhere; }
    main table { display: table; width: 100%; overflow-wrap: anywhere; }
    main th { overflow-wrap: normal; }
    img, tr, .theme-admonition, .docusaurus-mermaid-container { break-inside: avoid; }
    h1, h2, h3 { break-after: avoid; }
    ${css}
  `;
  document.head.append(style);
  const images = [...document.images];
  const decoded = await Promise.allSettled(images.map((image) => image.decode()));
  await document.fonts.ready;
  // The images that cannot be printed.
  return images.filter((_, i) => decoded[i].status === "rejected").map((image) => image.src.slice(0, 100));
}
