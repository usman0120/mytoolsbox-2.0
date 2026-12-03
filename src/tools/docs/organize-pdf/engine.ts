import { PDFDocument, degrees } from "pdf-lib";

/** One page in the output. `source` is a 0-based page index of the input, or null for a blank page. */
export interface PageSpec {
  source: number | null;
  /** Extra clockwise rotation in degrees (multiple of 90). */
  rotate: number;
}

const LETTER: [number, number] = [612, 792];

/** Builds a new PDF from the given page list, in order. Deleted pages are simply left out. */
export async function organizePDF(input: Uint8Array | ArrayBuffer, pages: PageSpec[]): Promise<Uint8Array> {
  if (!pages.length) throw new Error("Keep at least one page.");
  const src = await PDFDocument.load(input, { ignoreEncryption: false });
  const count = src.getPageCount();
  const out = await PDFDocument.create();
  out.setProducer("MyToolsBox");
  out.setCreator("MyToolsBox");
  let lastSize: [number, number] = LETTER;
  for (const spec of pages) {
    if (spec.source === null) {
      out.addPage(lastSize);
      continue;
    }
    if (spec.source < 0 || spec.source >= count) throw new Error(`Page ${spec.source + 1} doesn't exist in this PDF.`);
    const [copied] = await out.copyPages(src, [spec.source]);
    const base = copied.getRotation().angle;
    const angle = (((base + spec.rotate) % 360) + 360) % 360;
    copied.setRotation(degrees(angle));
    const { width, height } = copied.getSize();
    lastSize = [width, height];
    out.addPage(copied);
  }
  return out.save();
}

export async function countPages(input: Uint8Array | ArrayBuffer): Promise<number> {
  return (await PDFDocument.load(input)).getPageCount();
}
