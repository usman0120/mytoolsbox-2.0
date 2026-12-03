import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "docs.organize-pdf",
  space: "docs",
  category: "organize",
  slug: "organize-pdf",
  name: "Organize PDF",
  tagline: "Reorder, delete, rotate and add pages in a PDF.",
  keywords: ["organize pdf", "reorder pdf pages", "delete pdf pages", "rearrange pdf", "rotate pdf pages", "add blank page to pdf", "pdf page organizer"],
  synonyms: ["rearrange pages", "reorder pages", "remove pages from pdf", "pdf page manager"],
  jobs: ["change the order of pages in a pdf", "delete pages from a pdf", "rotate a few pages", "insert a blank page"],
  template: "file",
  input: [{ type: "pdf", accept: ["application/pdf"] }],
  output: [{ type: "pdf", accept: ["application/pdf"] }],
  engine: "client",
  seo: {
    title: "Organize PDF Pages – Reorder, Delete, Rotate",
    description: "Rearrange PDF pages with thumbnails: reorder, delete, rotate and insert blank pages, then download one PDF. Free, private, no sign-up; stays on your device.",
    h1: "Organize PDF pages",
  },
  howTo: [
    "Open a PDF to see every page as a thumbnail.",
    "Move pages up or down, rotate or delete them, and insert blank pages where you need them.",
    "Download the reorganized PDF.",
  ],
  faq: [
    { q: "How do I change the page order?", a: "Drag a page thumbnail to a new spot, or use the left and right arrows on each page. The number on each thumbnail is its new position." },
    { q: "Can I delete several pages at once?", a: "Yes. Mark any pages with the delete button; they are left out of the new PDF. You can restore a page before you download." },
    { q: "Does rotating change the content?", a: "No. Rotation only changes how the page is displayed, so text and images stay sharp and selectable." },
    { q: "How big is an inserted blank page?", a: "It matches the size of the page before it, or US Letter if it comes first." },
    { q: "Are my files uploaded?", a: "No. Pages are read and rebuilt in your browser, so the PDF never leaves your device." },
  ],
  related: ["docs.merge-pdf", "docs.split-pdf", "docs.rotate-pdf", "docs.compress-pdf"],
  status: "live",
  offline: true,
};

export default manifest;
