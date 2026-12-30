export interface PdfLink {
  name: string;
  title: string;
  description: string;
  href: string;
}

/** The PDFs of the site, for any page or component. pluginId: of a second instance. */
export function usePdfExports(pluginId?: string): PdfLink[];
