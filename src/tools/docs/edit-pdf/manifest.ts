import type { ToolManifest } from "@/tools/types";

const manifest: ToolManifest = {
  id: "docs.edit-pdf",
  space: "docs",
  category: "edit-sign",
  slug: "edit-pdf",
  name: "Edit PDF",
  tagline: "Highlight, add text, shapes, images and a signature to a PDF.",
  keywords: ["edit pdf", "pdf editor", "annotate pdf", "highlight pdf", "add text to pdf", "draw on pdf", "add image to pdf", "pdf annotation", "pdf notes"],
  synonyms: ["pdf editor", "annotate pdf", "add text to pdf", "highlight pdf"],
  jobs: ["highlight text in a PDF", "add text to a PDF", "draw boxes, circles and lines", "add an image or signature", "collect highlighted study notes"],
  template: "file",
  input: [{ type: "pdf", accept: ["application/pdf"] }],
  output: [{ type: "pdf", accept: ["application/pdf"] }],
  engine: "client",
  seo: {
    title: "Edit PDF Online – Highlight, Add Text and Sign",
    description: "Edit a PDF in your browser: highlight, add text, shapes, images and your signature, then download. Free, private, no sign-up. Files never leave your device.",
    h1: "Edit PDF",
  },
  howTo: [
    "Choose a PDF; its pages open right here.",
    "Pick a tool (Highlight, Text, Shapes, Image or Sign) and click or drag on a page.",
    "Download the edited PDF. Undo with Ctrl+Z, or Erase any edit.",
  ],
  faq: [
    { q: "Is my PDF uploaded?", a: "No. Pages are rendered and edited in this browser tab, and the edited PDF is written on your device." },
    { q: "Can I change the existing text in the PDF?", a: "Not directly. You can cover it with a white box and type new text on top, which works for most small corrections." },
    { q: "How do I sign a PDF?", a: "Choose Sign, draw your signature with a mouse, pen or finger, then click where it should go. You can place it on as many pages as you need." },
    { q: "Does it work with password-protected PDFs?", a: "Unlock the PDF first, then edit it. Edit PDF won't open encrypted files." },
    { q: "Can I keep notes from a textbook PDF?", a: "Yes. Study notes mode pulls the PDF's text so you can highlight passages, tag them and export your notes as Markdown." },
    { q: "Is there a page limit?", a: "Up to 300 pages and 100 MB, which covers almost every document. Split larger files first." },
  ],
  related: ["docs.sign-pdf", "docs.merge-pdf", "docs.compress-pdf", "docs.pdf-to-text"],
  legacySlugs: ["pdf-highlighter-notes"],
  status: "live",
  offline: true,
};

export default manifest;
