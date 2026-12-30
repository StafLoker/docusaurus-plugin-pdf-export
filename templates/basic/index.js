import defaults from "./settings.js";
import css from "./styles.js";

/** The parts of the basic template. own: what differs from settings.js, such as { company: { name: "Acme" } }. */
export default function basic(own = {}) {
  const settings = {
    ...defaults,
    ...own,
    company: { ...defaults.company, ...own.company },
    labels: { ...defaults.labels, ...own.labels },
  };
  const { company, documentType, productVersion, notice, tagline, logo, companyLogo, labels } = settings;
  const today = new Date();

  return {
    css,

    cover: ({ title, site, escape, asset }) => `
    ${logo ? `<img class="logo" src="${asset(logo)}" alt="">` : ""}
    <div class="name">
      <p class="product">${escape(site.title)}</p>
      <h1>${escape(title)}</h1>
      ${documentType ? `<p class="kind">${escape(documentType)}</p>` : ""}
      ${productVersion ? `<p>${escape(labels.version)} ${escape(productVersion)}</p>` : ""}
    </div>
    <footer>
      <span>${escape(company.name)}</span>
      <span>${escape(today.toLocaleDateString(site.locale, { month: "long", year: "numeric" }))}</span>
    </footer>`,

    documentInfo: ({ title, site, escape }) => {
      const facts = [
        [labels.product, site.title],
        [labels.title, title],
        [labels.document, documentType],
        [labels.version, productVersion],
        [labels.date, today.toLocaleDateString(site.locale, { day: "numeric", month: "long", year: "numeric" })],
      ].filter(([, value]) => value);

      return `
    <h2>${escape(labels.documentInfo)}</h2>
    <dl>${facts.map(([name, value]) => `<dt>${escape(name)}</dt><dd>${escape(value)}</dd>`).join("")}</dl>
    <div class="legal">
      ${company.name ? `<p>© ${today.getFullYear()} ${escape(company.name.replace(/\.$/, ""))}. ${escape(labels.rights)}</p>` : ""}
      ${notice ? `<p>${escape(notice)}</p>` : ""}
    </div>`;
    },

    contents: ({ chapters, escape }) => `
    <h2>${escape(labels.contents)}</h2>
    <ol>${chapters.map(({ anchor, title }) => `<li><a href="#${anchor}">${escape(title)}</a></li>`).join("")}</ol>`,

    backCover: ({ escape, asset }) => {
      const links = contactLinks(company, escape);
      const blocks = [
        companyLogo && `<img class="logo" src="${asset(companyLogo)}" alt="">`,
        tagline && `<p>${escape(tagline)}</p>`,
        links && `<h2>${escape(labels.help)}</h2><p>${links}</p>`,
        company.hours && `<p class="hours">${escape(company.hours)}</p>`,
      ].filter(Boolean);
      const footer = company.name ? `<footer><span>© ${today.getFullYear()} ${escape(company.name)}</span></footer>` : "";

      // With nothing to say, the sheet is left out instead of printed blank.
      return blocks.length || footer ? `<div class="name">${blocks.join("")}</div>${footer}` : null;
    },

    // A margin box with no text is not drawn, and would cut the rule of the header or footer: a space keeps it.
    header: ({ title, site }) => ({ left: `${site.title} · ${title}`, right: documentType || " " }),

    footer: () => ({ left: company.name ? `© ${today.getFullYear()} ${company.name}` : " ", right: "{page} / {pages}" }),
  };
}

function contactLinks(company, escape) {
  const contacts = [
    company.email && [`mailto:${company.email}`, company.email],
    company.phone && [`tel:${company.phone.replaceAll(" ", "")}`, company.phone],
    company.url && [company.url, company.url.replace(/^https?:\/\//, "")],
  ].filter(Boolean);

  return contacts.map(([href, text]) => `<a href="${escape(href)}">${escape(text)}</a>`).join("<br>");
}
