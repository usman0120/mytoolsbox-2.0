import { describe, expect, it } from "vitest";
import { PDFDocument, degrees } from "pdf-lib";
import { applyEdits, boxToUserRect, displaySize, normalizeBox, normalizeRotation, toUserSpace, type PdfEdit } from "./engine";

// 1x1 transparent PNG.
const PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
);

async function fixture(rotations: number[] = [0]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const r of rotations) doc.addPage([600, 800]).setRotation(degrees(r));
  return doc.save();
}

describe("coordinate mapping", () => {
  const portrait = { width: 600, height: 800, rotation: 0 };

  it("maps top-left display fractions to bottom-left user space", () => {
    expect(toUserSpace(portrait, 0, 0)).toEqual({ x: 0, y: 800 });
    expect(toUserSpace(portrait, 1, 1)).toEqual({ x: 600, y: 0 });
    expect(toUserSpace(portrait, 0.5, 0.25)).toEqual({ x: 300, y: 600 });
  });

  it("handles rotated pages so display corners land on the right user corners", () => {
    // 90° clockwise: display top-left is user bottom-left; display bottom-left is user bottom-right.
    expect(toUserSpace({ ...portrait, rotation: 90 }, 0, 0)).toEqual({ x: 0, y: 0 });
    expect(toUserSpace({ ...portrait, rotation: 90 }, 0, 1)).toEqual({ x: 600, y: 0 });
    // 180°: display top-left is user bottom-right.
    expect(toUserSpace({ ...portrait, rotation: 180 }, 0, 0)).toEqual({ x: 600, y: 0 });
    // 270°: display top-left is user top-right.
    expect(toUserSpace({ ...portrait, rotation: 270 }, 0, 0)).toEqual({ x: 600, y: 800 });
    expect(displaySize({ ...portrait, rotation: 90 })).toEqual({ width: 800, height: 600 });
  });

  it("keeps boxes axis-aligned with positive size", () => {
    expect(boxToUserRect(portrait, { x: 0.1, y: 0.1, w: 0.5, h: 0.25 })).toEqual({ x: 60, y: 520, width: 300, height: 200 });
    const r = boxToUserRect({ ...portrait, rotation: 90 }, { x: 0, y: 0, w: 0.5, h: 0.5 });
    expect(r).toEqual({ x: 0, y: 0, width: 300, height: 400 });
  });

  it("normalizes boxes drawn backwards and clamps them to the page", () => {
    expect(normalizeBox({ x: 0.5, y: 0.5, w: -0.2, h: -0.1 })).toEqual({ x: 0.3, y: 0.4, w: 0.2, h: 0.1 });
    expect(normalizeBox({ x: 0.9, y: 0.9, w: 0.5, h: 0.5 }).w).toBeCloseTo(0.1);
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(450)).toBe(90);
  });
});

describe("applyEdits", () => {
  const all: PdfEdit[] = [
    { id: "h", page: 0, kind: "highlight", x: 0.1, y: 0.1, w: 0.3, h: 0.03, color: "#ffeb3b" },
    { id: "t", page: 0, kind: "text", x: 0.1, y: 0.2, text: "Hello\nSecond line", size: 0.02, color: "#111111" },
    { id: "r", page: 0, kind: "rect", x: 0.2, y: 0.4, w: 0.2, h: 0.1, color: "#e53935", strokeWidth: 2 },
    { id: "e", page: 0, kind: "ellipse", x: 0.5, y: 0.4, w: 0.2, h: 0.1, color: "#1e88e5", strokeWidth: 2 },
    { id: "l", page: 1, kind: "line", x1: 0.1, y1: 0.1, x2: 0.9, y2: 0.9, color: "#000000", strokeWidth: 3 },
    { id: "i", page: 1, kind: "image", x: 0.6, y: 0.8, w: 0.3, h: 0.1, data: PNG, mime: "image/png" },
  ];

  it("writes every kind of edit and keeps the page count", async () => {
    const out = await applyEdits(await fixture([0, 90]), all);
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(2);
    expect(out.byteLength).toBeGreaterThan((await fixture([0, 90])).byteLength);
  });

  it("returns an unchanged, valid PDF when there are no edits", async () => {
    const doc = await PDFDocument.load(await applyEdits(await fixture(), []));
    expect(doc.getPageCount()).toBe(1);
  });

  it("refuses an edit on a page that doesn't exist", async () => {
    await expect(applyEdits(await fixture(), [{ ...all[0], page: 3 } as PdfEdit])).rejects.toThrow(/Page 4/);
  });
});
