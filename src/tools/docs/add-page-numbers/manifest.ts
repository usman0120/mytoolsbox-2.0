import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "docs.add-page-numbers",
  space: "docs",
  category: "edit-sign",
  slug: "add-page-numbers",
  name: "Add Page Numbers",
  tagline: "Number the pages of a PDF, in any corner or centered.",
  keywords: ["add page numbers to pdf", "number pdf pages", "pdf page numbering", "insert page numbers pdf", "page x of y pdf"],
  synonyms: ["number pages", "paginate pdf", "pdf pagination", "page numbering"],
  jobs: ["add page numbers to a pdf", "start numbering from a different page", "skip the cover page when numbering", "show page x of y"],
  template: "file",
  input: [{ type: "pdf", accept: ["application/pdf"] }],
  output: [{ type: "pdf", accept: ["application/pdf"] }],
  engine: "client",
  seo: {
    title: "Add Page Numbers to PDF Online – Free",
    description: "Add page numbers to a PDF: choose the position, style, start number and size, and skip the cover page if you like. Free and private; stays on your device.",
    h1: "Add page numbers to a PDF",
  },
  howTo: [
    "Open the PDF you want to number.",
    "Pick the position, format, start number and size.",
    "Download the numbered PDF.",
  ],
  faq: [
    { q: "Can I skip the cover page?", a: "Yes. Turn on Skip first page and numbering begins on page two, using your start number." },
    { q: "What formats are available?", a: "Plain numbers (1), Page 1, and Page 1 of N. The total in the last style counts only the pages that are numbered." },
    { q: "Can I start from a number other than 1?", a: "Yes. Set the start number, for example 5 if this PDF continues a longer document." },
    { q: "Where can the number go?", a: "Top or bottom of the page, at the left, center or right." },
    { q: "Are my files uploaded?", a: "No. Numbers are added in your browser, so the PDF never leaves your device." },
  ],
  related: ["docs.watermark-pdf", "docs.merge-pdf", "docs.edit-pdf", "docs.sign-pdf"],
  status: "live",
  offline: true,
};

export default manifest;
