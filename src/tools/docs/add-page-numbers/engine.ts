import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type NumberPosition = "bottom-left" | "bottom-center" | "bottom-right" | "top-left" | "top-center" | "top-right";
export type NumberFormat = "number" | "page" | "page-of";

export interface PageNumberOptions {
  position: NumberPosition;
  format: NumberFormat;
  /** Number shown on the first numbered page. */
  start: number;
  fontSize: number;
  /** Distance from the page edge in points. */
  margin: number;
  skipFirst: boolean;
}

export const DEFAULT_OPTIONS: PageNumberOptions = {
  position: "bottom-center",
  format: "number",
  start: 1,
  fontSize: 11,
  margin: 28,
  skipFirst: false,
};

export function formatLabel(format: NumberFormat, n: number, total: number): string {
  if (format === "page") return `Page ${n}`;
  if (format === "page-of") return `Page ${n} of ${total}`;
  return String(n);
}

/** Stamps page numbers onto every page (optionally skipping the first). */
export async function addPageNumbers(input: Uint8Array | ArrayBuffer, options: Partial<PageNumberOptions> = {}): Promise<Uint8Array> {
  const o = { ...DEFAULT_OPTIONS, ...options };
  const doc = await PDFDocument.load(input);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const firstIndex = o.skipFirst ? 1 : 0;
  // "Page 1 of N" counts the last number shown, so skipping the cover doesn't inflate N.
  const lastNumber = o.start + (pages.length - 1 - firstIndex);
  pages.forEach((page, i) => {
    if (i < firstIndex) return;
    const n = o.start + (i - firstIndex);
    const label = formatLabel(o.format, n, lastNumber);
    const { width, height } = page.getSize();
    const w = font.widthOfTextAtSize(label, o.fontSize);
    const [v, h] = o.position.split("-") as ["top" | "bottom", "left" | "center" | "right"];
    const x = h === "left" ? o.margin : h === "right" ? width - o.margin - w : (width - w) / 2;
    const y = v === "bottom" ? o.margin : height - o.margin - o.fontSize;
    page.drawText(label, { x, y, size: o.fontSize, font, color: rgb(0.2, 0.2, 0.2) });
  });
  return doc.save();
}
