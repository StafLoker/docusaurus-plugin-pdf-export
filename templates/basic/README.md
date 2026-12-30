# basic

A template with every part of the PDF: cover, document information, contents, header, footer and back cover.

```text
   cover                  documentInfo           contents
 +--------------------+ +--------------------+ +--------------------+
 |                    | |                    | | site · title  type |
 | [logo]             | | Document           | | ------------------ |
 |                    | | information        | |                    |
 |                    | |                    | | Contents           |
 | SITE               | | Product    ...     | |                    |
 | Title              | | Title      ...     | | 1. First chapter   |
 | documentType       | | Document   ...     | | 2. Second chapter  |
 | Version x *        | | Version    ...  *  | |                    |
 |                    | | Date       ...     | |                    |
 |                    | |                    | |                    |
 |                    | | © year company     | | ------------------ |
 | company      date  | | notice             | | © year company 3/8 |
 +--------------------+ +--------------------+ +--------------------+

   chapters                                      backCover
 +--------------------+                        +--------------------+
 | site · title  type |                        |                    |
 | ------------------ |                        |   [companyLogo]    |
 |                    |                        |      tagline       |
 | # Chapter          |                        |                    |
 | text of the docs   |                        |     Need help?     |
 |                    |                        |       email        |
 |                    |                        |       phone        |
 |                    |                        |        url         |
 |                    |                        |       hours        |
 | ------------------ |                        |                    |
 | © year company 4/8 |                        | © year company     |
 +--------------------+                        +--------------------+

 * only with productVersion
```

## Usage

```js
// docusaurus.config.js
import basic from "@stafloker/docusaurus-plugin-pdf-export/templates/basic/index.js";

// options of the plugin
{
  pdfs,
  ...basic({
    company: { name: "Acme", email: "help@acme.example" },
    logo: "static/img/logo.svg",
    productVersion: "2.3",
  }),
}
```

## Settings

Pass only what differs from [`settings.js`](settings.js). `company` and `labels` are merged key by key. No field is required: what you do not set is not printed, and a back cover with nothing on it is left out.

| Setting | Default | Printed on |
| --- | --- | --- |
| `company.name` | empty | cover, document information, footer, back cover |
| `company.email`, `.phone`, `.url`, `.hours` | empty | back cover |
| `documentType` | empty | cover, document information, header |
| `productVersion` | empty | cover, document information |
| `notice` | empty | document information |
| `tagline` | empty | back cover |
| `logo` | empty | cover |
| `companyLogo` | empty | back cover |
| `labels` | English texts | the headings and field names |

The styles are in [`styles.js`](styles.js).
