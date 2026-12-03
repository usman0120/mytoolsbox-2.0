import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "docs.pdf-to-excel",
  space: "docs",
  category: "convert",
  slug: "pdf-to-excel",
  name: "PDF to Excel",
  tagline: "Pull tables out of a text PDF into an Excel workbook.",
  keywords: ["pdf to excel", "pdf to xlsx", "extract table from pdf", "convert pdf table to excel", "pdf to spreadsheet"],
  synonyms: ["pdf to xlsx", "pdf table to excel", "pdf to spreadsheet"],
  jobs: ["extract a table from a pdf", "turn a pdf statement into a spreadsheet", "copy pdf data into excel"],
  template: "file",
  input: [{ type: "pdf", accept: ["application/pdf"] }],
  output: [{ type: "xlsx" }],
  engine: "client",
  seo: {
    title: "PDF to Excel Online – Extract PDF Tables to XLSX",
    description: "Extract tables from a text PDF into an Excel workbook, with one sheet per page or a single sheet. Free and private; your PDF never leaves your device.",
    h1: "Convert PDF to Excel",
  },
  howTo: [
    "Open a PDF that contains tables.",
    "Choose one sheet per page or a single sheet.",
    "Download the Excel file and check the columns.",
  ],
  faq: [
    { q: "Which PDFs work best?", a: "PDFs with real, selectable text and simple tables with clear columns, such as exported reports and statements." },
    { q: "Why is my scanned PDF empty?", a: "A scan is a picture, so there is no text to read. Run it through OCR PDF first, then convert the searchable result." },
    { q: "Will every table come out perfectly?", a: "No. Merged cells, tables without clear spacing, and multi-line cells can land in the wrong column. Check the result and tidy it in Excel." },
    { q: "Are numbers kept as numbers?", a: "Yes. Values like 1,200.50 become numbers so you can sum and sort them. Values with leading zeros stay as text." },
    { q: "Is my PDF uploaded?", a: "No. The PDF is read in your browser and the workbook is built on your device." },
    { q: "Can I get everything on one sheet?", a: "Yes. Choose the single-sheet option to stack all pages one after another." },
  ],
  related: ["docs.ocr-pdf", "docs.pdf-to-text", "docs.csv-to-excel", "docs.excel-to-pdf"],
  status: "live",
  offline: true,
};

export default manifest;
