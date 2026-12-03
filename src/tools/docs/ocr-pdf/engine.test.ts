import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { buildSearchablePdf, fitFontSize, sanitizeForFont } from "./engine";

async function jpegFixture(): Promise<Uint8Array> {
  // Minimal valid baseline JPEG (1x1).
  const b64 =
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

describe("ocr-pdf engine", () => {
  it("drops characters the font cannot encode", () => {
    const set = new Set([..."Hi"].map((c) => c.codePointAt(0)!));
    expect(sanitizeForFont("Hi漢", set)).toBe("Hi");
    expect(sanitizeForFont("漢", set)).toBe("");
  });

  it("fits font size to the box", () => {
    expect(fitFontSize(100, 10, 1)).toBeCloseTo(8.5);
    expect(fitFontSize(10, 10, 5)).toBeCloseTo(2);
  });

  it("builds one page per input with the text layer", async () => {
    const bytes = await buildSearchablePdf([
      {
        jpeg: await jpegFixture(),
        width: 200,
        height: 100,
        pxWidth: 400,
        pxHeight: 200,
        words: [
          { text: "Hello", x0: 10, y0: 10, x1: 120, y1: 40 },
          { text: "漢", x0: 0, y0: 0, x1: 5, y1: 5 },
        ],
      },
    ]);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getSize()).toEqual({ width: 200, height: 100 });
  });
});
