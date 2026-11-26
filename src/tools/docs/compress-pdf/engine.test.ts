import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { compressPDF, pdfFromPageImages } from "./engine";

// Smallest valid baseline JPEG (1×1, grey).
const JPEG = Uint8Array.from(
  atob(
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  ),
  (c) => c.charCodeAt(0),
);

async function samplePdf(): Promise<File> {
  const doc = await PDFDocument.create();
  doc.setTitle("Secret title");
  doc.setAuthor("Someone");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++) doc.addPage([612, 792]).drawText(`Page ${i + 1}`, { x: 72, y: 700, size: 24, font });
  return new File([(await doc.save({ useObjectStreams: false })) as BlobPart], "sample.pdf", { type: "application/pdf" });
}

describe("compressPDF", () => {
  it("keeps every page and strips identifying metadata on Recommended", async () => {
    const res = await compressPDF(await samplePdf(), { level: "recommended" });
    expect(res.status).toBe("success");
    const out = await PDFDocument.load(await res.outputBlob!.arrayBuffer());
    expect(out.getPageCount()).toBe(3);
    expect(out.getTitle() ?? "").toBe("");
    expect(out.getAuthor() ?? "").toBe("");
  });

  it("refuses a file that isn't a PDF", async () => {
    const res = await compressPDF(new File(["hello"], "note.txt", { type: "text/plain" }));
    expect(res.status).toBe("unsupported");
  });
});

describe("pdfFromPageImages", () => {
  it("builds one page per image at the original page size", async () => {
    const bytes = await pdfFromPageImages([
      { jpeg: JPEG, width: 612, height: 792 },
      { jpeg: JPEG, width: 792, height: 612 },
    ]);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(1).getSize()).toEqual({ width: 792, height: 612 });
  });

  it("refuses an empty page list", async () => {
    await expect(pdfFromPageImages([])).rejects.toThrow();
  });
});
