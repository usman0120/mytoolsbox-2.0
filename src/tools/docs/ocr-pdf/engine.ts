/** Pure TS: builds a searchable PDF from page images plus recognized word boxes (pixel space, top-left origin). */
import { PDFDocument, StandardFonts, type PDFFont } from "pdf-lib";

export interface OcrWord {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrPage {
  /** JPEG bytes of the page image. */
  jpeg: Uint8Array;
  /** Page size in PDF points. */
  width: number;
  height: number;
  /** Image size in pixels (the coordinate space of the word boxes). */
  pxWidth: number;
  pxHeight: number;
  words: OcrWord[];
}

/** Keeps only characters the standard Helvetica font can encode. */
export function sanitizeForFont(text: string, supported: ReadonlySet<number>): string {
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (supported.has(cp)) out += ch;
  }
  return out.trim();
}

/** Font size (points) that fits a word box: no taller than the box, no wider than it. */
export function fitFontSize(boxWidth: number, boxHeight: number, widthAtSize1: number): number {
  let size = Math.max(1, boxHeight * 0.85);
  if (widthAtSize1 > 0 && boxWidth > 0) size = Math.min(size, boxWidth / widthAtSize1);
  return Math.max(1, size);
}

export async function buildSearchablePdf(pages: OcrPage[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font: PDFFont = await doc.embedFont(StandardFonts.Helvetica);
  const supported = new Set(font.getCharacterSet());
  for (const p of pages) {
    const page = doc.addPage([p.width, p.height]);
    const img = await doc.embedJpg(p.jpeg);
    page.drawImage(img, { x: 0, y: 0, width: p.width, height: p.height });
    const sx = p.width / p.pxWidth;
    const sy = p.height / p.pxHeight;
    for (const w of p.words) {
      const text = sanitizeForFont(w.text, supported);
      if (!text) continue;
      const boxW = (w.x1 - w.x0) * sx;
      const boxH = (w.y1 - w.y0) * sy;
      const size = fitFontSize(boxW, boxH, font.widthOfTextAtSize(text, 1));
      page.drawText(text, {
        x: w.x0 * sx,
        // Baseline sits a little above the bottom of the box.
        y: p.height - w.y1 * sy + boxH * 0.2,
        size,
        font,
        opacity: 0,
      });
    }
  }
  return doc.save();
}
