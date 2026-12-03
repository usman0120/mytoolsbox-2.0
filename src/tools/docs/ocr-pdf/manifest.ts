import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "docs.ocr-pdf",
  space: "docs",
  category: "ocr",
  slug: "ocr-pdf",
  name: "OCR PDF",
  tagline: "Turn a scanned PDF into a searchable, copyable PDF.",
  keywords: ["ocr pdf", "searchable pdf", "scanned pdf to text", "make pdf searchable", "pdf text recognition"],
  synonyms: ["make pdf searchable", "scanned pdf ocr", "recognize text in pdf"],
  jobs: ["make a scanned pdf searchable", "copy text from a scanned pdf", "search inside a scan"],
  template: "file",
  input: [{ type: "pdf", accept: ["application/pdf"] }],
  output: [{ type: "pdf", accept: ["application/pdf"] }],
  engine: "client",
  seo: {
    title: "OCR PDF Online – Make Scanned PDFs Searchable",
    description: "Make a scanned PDF searchable and copyable with OCR. Pick the language and get a PDF with a hidden text layer. Free and private; runs on your device.",
    h1: "OCR a scanned PDF",
  },
  howTo: [
    "Open the scanned PDF.",
    "Choose the language of the text on the pages.",
    "Run OCR and download the searchable PDF.",
  ],
  faq: [
    { q: "What does OCR PDF do?", a: "It reads the text in page images and adds it as an invisible layer, so you can search, select and copy text while the pages look exactly the same." },
    { q: "Is my PDF uploaded?", a: "No. Pages are rendered and recognized in your browser. The language data is downloaded once, but your document never leaves your device." },
    { q: "How accurate is it?", a: "Clean, straight scans of printed text work best. Handwriting, skewed pages, low resolution and unusual fonts lower accuracy." },
    { q: "Why is it slow on long files?", a: "Recognition runs page by page on your own device. Expect several seconds per page, and split very long documents first." },
    { q: "Does it support languages other than English?", a: "Yes, pick from the language list before you start. The searchable layer is best for Latin-script languages; characters outside the basic Latin set can't be placed in the text layer." },
    { q: "Will the file get bigger?", a: "Yes. Pages are rebuilt from images at about 200 dpi, so the result is usually larger than a compressed scan. Use Compress PDF afterwards if needed." },
  ],
  related: ["docs.pdf-to-text", "docs.compress-pdf", "docs.pdf-to-word", "docs.edit-pdf"],
  status: "live",
  offline: true,
};

export default manifest;
