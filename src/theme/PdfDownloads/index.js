import Heading from "@theme/Heading";
import Layout from "@theme/Layout";
import { usePdfExports } from "@stafloker/docusaurus-plugin-pdf-export/client";

import styles from "./styles.module.css";

// oml-ignore: one-line-function -- a React component
export default function PdfDownloads({ data: { id, title, description, label } }) {
  return (
    <Layout title={title} description={description}>
      <main className="container margin-vert--xl">
        <Heading as="h1">{title}</Heading>
        {description && <p>{description}</p>}
        <ul className={`clean-list ${styles.list}`}>
          {usePdfExports(id).map((pdf) => (
            <li key={pdf.name}>
              <a className={styles.entry} href={pdf.href} download>
                <strong>{pdf.title}</strong>
                <span>{pdf.description}</span>
                <strong>{label}</strong>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </Layout>
  );
}
