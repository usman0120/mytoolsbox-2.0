import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { addPageNumbers, formatLabel } from "./engine";

async function fixture(n: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < n; i++) doc.addPage([612, 792]);
  return doc.save();
}

describe("formatLabel", () => {
  it("formats the three styles", () => {
    expect(formatLabel("number", 3, 9)).toBe("3");
    expect(formatLabel("page", 3, 9)).toBe("Page 3");
    expect(formatLabel("page-of", 3, 9)).toBe("Page 3 of 9");
  });
});

describe("addPageNumbers", () => {
  it("keeps the page count and adds content to each page", async () => {
    const src = await fixture(3);
    const out = await addPageNumbers(src, { format: "page-of", position: "top-right" });
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(3);
    expect(out.byteLength).toBeGreaterThan(src.byteLength);
  });

  it("skips the first page", async () => {
    const src = await fixture(2);
    const all = await addPageNumbers(src, {});
    const skipped = await addPageNumbers(src, { skipFirst: true });
    expect(skipped.byteLength).toBeLessThan(all.byteLength);
  });

  it("works for every position", async () => {
    const src = await fixture(1);
    for (const position of ["bottom-left", "bottom-center", "bottom-right", "top-left", "top-center", "top-right"] as const) {
      await expect(addPageNumbers(src, { position })).resolves.toBeInstanceOf(Uint8Array);
    }
  });
});
