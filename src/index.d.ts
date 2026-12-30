/** What every part of a PDF receives. */
export interface PdfContext {
  name: string;
  title: string;
  description: string;
  data: Record<string, unknown>;
  chapters: { anchor: string; title: string; html: string }[];
  site: { title: string; url: string; locale: string };
  /** Text made safe to put in HTML. */
  escape(text: unknown): string;
  /** An image of the site, path from its root, as a data URL. */
  asset(path: string): string;
}

/** Texts of the running header or footer. {page} and {pages} are the page numbers. */
export interface MarginTexts {
  left?: string;
  center?: string;
  right?: string;
}

type Part<Result> = false | ((context: PdfContext) => Result | Promise<Result>);

/** The parts of a PDF. One that is missing or false is not printed. */
export interface PdfParts {
  cover?: Part<string>;
  documentInfo?: Part<string>;
  contents?: Part<string>;
  backCover?: Part<string>;
  header?: Part<MarginTexts>;
  footer?: Part<MarginTexts>;
  css?: string;
}

export interface PdfEntry extends PdfParts {
  /** Letters, digits, "-" and "_". */
  name: string;
  title: string;
  /** Docs folder, from the site root. */
  path: string;
  description?: string;
  data?: Record<string, unknown>;
}

export interface PdfExportOptions extends PdfParts {
  id?: string;
  pdfs: PdfEntry[];
  enabled?: boolean;
  outDir?: string;
  /** Takes {site}, {title}, {name}, {locale} and {date}; {title} or {name} is required. */
  fileName?: string;
  chromePath?: string;
  chromeArgs?: string[];
  downloadPage?: false | { path?: string; title?: string; description?: string; label?: string };
}

export default function pdfExport(context: unknown, options: PdfExportOptions): unknown;
export function pdfFileName(template: string, values: Record<string, string>): string;
export function validateOptions(args: { options: unknown; validate: unknown }): unknown;
