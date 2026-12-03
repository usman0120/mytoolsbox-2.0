import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { organizePDF } from "./engine";

async function fixture(sizes: [number, number][]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const s of sizes) doc.addPage(s);
  return doc.save();
}

describe("organizePDF", () => {
  it("reorders and deletes pages", async () => {
    const bytes = await fixture([[100, 100], [200, 200], [300, 300]]);
    const out = await PDFDocument.load(await organizePDF(bytes, [{ source: 2, rotate: 0 }, { source: 0, rotate: 0 }]));
    expect(out.getPageCount()).toBe(2);
    expect(out.getPage(0).getSize().width).toBe(300);
    expect(out.getPage(1).getSize().width).toBe(100);
  });

  it("rotates pages cumulatively", async () => {
    const bytes = await fixture([[100, 100]]);
    const once = await organizePDF(bytes, [{ source: 0, rotate: 90 }]);
    const twice = await organizePDF(once, [{ source: 0, rotate: 270 }]);
    expect((await PDFDocument.load(once)).getPage(0).getRotation().angle).toBe(90);
    expect((await PDFDocument.load(twice)).getPage(0).getRotation().angle).toBe(0);
  });

  it("inserts a blank page matching the previous page size", async () => {
    const bytes = await fixture([[250, 400]]);
    const out = await PDFDocument.load(await organizePDF(bytes, [{ source: 0, rotate: 0 }, { source: null, rotate: 0 }]));
    expect(out.getPageCount()).toBe(2);
    expect(out.getPage(1).getSize()).toEqual({ width: 250, height: 400 });
  });

  it("rejects an empty page list and bad indexes", async () => {
    const bytes = await fixture([[100, 100]]);
    await expect(organizePDF(bytes, [])).rejects.toThrow();
    await expect(organizePDF(bytes, [{ source: 5, rotate: 0 }])).rejects.toThrow();
  });
});
