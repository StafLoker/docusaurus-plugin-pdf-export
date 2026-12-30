import { usePluginData } from "@docusaurus/useGlobalData";

/** The PDFs of the site as { name, title, description, href }, for any page or component. pluginId: of a second instance. */
// oml-ignore: one-line-function -- public hook of the package
export function usePdfExports(pluginId) {
  return usePluginData("docusaurus-plugin-pdf-export", pluginId).pdfs;
}
