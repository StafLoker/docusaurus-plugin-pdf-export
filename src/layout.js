import { AssetError, PartError } from "./errors.js";

export const PARTS = ["cover", "documentInfo", "contents", "backCover", "header", "footer"];

const SIDES = ["left", "center", "right"];
// {page} and {pages} in a header or footer text.
const PAGE_NUMBER = /(\{pages?\})/;
// Only what puts each part on its own sheet. The pages named "interior" carry the header and the footer.
const STRUCTURE = `
  @page { size: A4; margin: 20mm 15mm; }
  .pdf-page, .pdf-chapter { break-before: page; }
  main > :first-child { break-before: auto; }
  .pdf-contents, .pdf-chapter { page: interior; }
`;

/** The whole book as { html, css }. A part that is missing or false is left out. */
export async function layoutBook(parts, book) {
  const cover = await sheet(parts, "cover", book);
  const documentInfo = await sheet(parts, "documentInfo", book);
  const contents = await sheet(parts, "contents", book);
  const chapters = book.chapters.map(({ anchor, html }) => `<section id="${anchor}" class="pdf-chapter">${html}</section>`);
  const backCover = await sheet(parts, "backCover", book);
  const header = await marginRules(parts, "header", book);
  const footer = await marginRules(parts, "footer", book);

  return {
    html: [cover, documentInfo, contents, ...chapters, backCover].join(""),
    css: `${STRUCTURE}
      @page interior { font: 8pt sans-serif; ${header} ${footer} }
      ${parts.css ?? ""}`,
  };
}

/** What the part of the site returns, or null when the site gives none. */
async function runPart(parts, name, book) {
  let result = null;

  if (parts[name]) {
    try {
      result = await parts[name](book);
    } catch (error) {
      if (!(error instanceof AssetError)) throw error;
      throw new PartError(`pdf "${book.name}": ${name}: ${error.message}`, { cause: error });
    }
  }
  return result;
}

async function sheet(parts, name, book) {
  const html = await runPart(parts, name, book);
  // documentInfo gives the class pdf-document-info.
  const className = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

  if (html !== null && typeof html !== "string") {
    throw new PartError(`pdf "${book.name}": ${name} must return an HTML string`);
  }
  return html === null ? "" : `<section class="pdf-page pdf-${className}">${html}</section>`;
}

/** The @page margin boxes of a header or a footer. */
async function marginRules(parts, name, book) {
  const texts = await runPart(parts, name, book);
  const edge = name === "header" ? "top" : "bottom";
  const rules = [];

  if (texts !== null) {
    if (typeof texts !== "object" || !Object.keys(texts).every((side) => SIDES.includes(side))) {
      throw new PartError(`pdf "${book.name}": ${name} must return { ${SIDES.join(", ")} }`);
    }
    for (const [side, text] of Object.entries(texts)) {
      if (text) rules.push(`@${edge}-${side} { content: ${cssContent(text)}; }`);
    }
  }
  return rules.join(" ");
}

/** "Page {page}" becomes "Page " counter(page). */
function cssContent(text) {
  const pieces = String(text).split(PAGE_NUMBER).filter(Boolean);

  return pieces.map((piece) => (PAGE_NUMBER.test(piece) ? `counter(${piece.slice(1, -1)})` : JSON.stringify(piece))).join(" ");
}
