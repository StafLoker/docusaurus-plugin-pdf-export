export default `
  @page interior {
    @top-left { width: 70%; margin-bottom: 6mm; vertical-align: bottom; border-bottom: 1px solid #ccc; }
    @top-right { width: 30%; margin-bottom: 6mm; vertical-align: bottom; border-bottom: 1px solid #ccc; }
    @bottom-left { width: 80%; margin-top: 6mm; vertical-align: top; border-top: 1px solid #ccc; }
    @bottom-right { width: 20%; margin-top: 6mm; vertical-align: top; border-top: 1px solid #ccc; }
  }
  main { font-size: 11pt; }
  .pdf-cover, .pdf-document-info, .pdf-back-cover { display: flex; flex-direction: column; height: 250mm; }
  .pdf-page footer { display: flex; justify-content: space-between; margin-top: auto; padding: 4mm 0 0; border-top: 1px solid #ccc; font-size: 9pt; background: none; color: inherit; }
  .pdf-cover .logo { width: 35mm; align-self: flex-start; }
  .pdf-cover .name { margin-top: 55mm; }
  .pdf-cover h1 { font-size: 32pt; }
  .pdf-cover .product { text-transform: uppercase; letter-spacing: 0.2em; font-weight: 600; margin: 0; }
  .pdf-cover .kind { font-size: 14pt; border-top: 3px solid currentColor; padding-top: 4mm; display: inline-block; }
  .pdf-document-info dl { display: grid; grid-template-columns: 35mm 1fr; gap: 3mm; }
  .pdf-document-info dt { font-weight: 600; }
  .pdf-document-info dd { margin: 0; }
  .pdf-document-info .legal { margin-top: auto; font-size: 9pt; }
  .pdf-back-cover { text-align: center; }
  .pdf-back-cover .name { margin-top: 45mm; }
  .pdf-back-cover .logo { width: 55mm; margin-bottom: 12mm; }
  .pdf-back-cover h2 { margin-top: 20mm; }
  .pdf-back-cover .hours { font-size: 9pt; }
`;
