import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "docs.excel-to-pdf",
  space: "docs",
  category: "convert",
  slug: "excel-to-pdf",
  name: "Excel to PDF",
  tagline: "Turn a spreadsheet or CSV into clean PDF table pages.",
  keywords: ["excel to pdf", "xlsx to pdf", "csv to pdf", "convert spreadsheet to pdf", "print excel as pdf"],
  synonyms: ["xlsx to pdf", "spreadsheet to pdf", "csv to pdf"],
  jobs: ["convert an excel sheet to pdf", "share a spreadsheet as a pdf", "print a csv as a table"],
  template: "file",
  input: [{ type: "xlsx", accept: [".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".csv", "text/csv"] }],
  output: [{ type: "pdf", accept: ["application/pdf"] }],
  engine: "client",
  seo: {
    title: "Excel to PDF Online – Convert XLSX and CSV to PDF",
    description: "Convert an Excel workbook or CSV into a PDF table. Choose A4 or Letter, orientation and a repeating header row. Free and private; files stay on your device.",
    h1: "Convert Excel to PDF",
  },
  howTo: [
    "Open an .xlsx or .csv file.",
    "Pick the page size, orientation and sheets.",
    "Download the PDF.",
  ],
  faq: [
    { q: "Which files are supported?", a: "Modern Excel workbooks (.xlsx) and CSV files. Older .xls files should be re-saved as .xlsx in Excel first." },
    { q: "Are formulas and formatting kept?", a: "The PDF shows each cell's saved value in a clean table. Colors, borders, charts, images and number or date formats are not reproduced." },
    { q: "What happens to wide sheets?", a: "Text is shrunk down to a small size and columns are fitted to the page. Landscape works best for sheets with many columns, and very long cell text is cut short." },
    { q: "Does the header row repeat?", a: "Yes. The first row is repeated at the top of every page unless you turn it off." },
    { q: "Can I convert only one sheet?", a: "Yes. Choose a single sheet, or keep all sheets to put each one on its own pages." },
    { q: "Is my spreadsheet uploaded?", a: "No. The file is read and the PDF is built in your browser." },
  ],
  related: ["docs.csv-to-excel", "docs.pdf-to-excel", "docs.text-to-pdf", "docs.merge-pdf"],
  status: "live",
  offline: true,
};

export default manifest;
