import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { UnsupportedEncryptionError, WrongPasswordError, protectPDF, unlockPDF } from "./engine";

async function fixture(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.setTitle("Secret plan");
  for (let i = 1; i <= 2; i++) doc.addPage([300, 300]).drawText(`Page ${i}`, { x: 20, y: 200, font, size: 18 });
  return doc.save({ useObjectStreams: false });
}

const text = (b: Uint8Array) => new TextDecoder("latin1").decode(b);

describe("protectPDF", () => {
  it("encrypts the file and refuses an empty password", async () => {
    const src = await fixture();
    const out = await protectPDF(src, "hunter2");
    expect(text(out)).toContain("/Encrypt");
    await expect(protectPDF(src, "")).rejects.toThrow();
  });

  it("refuses an already protected file", async () => {
    const out = await protectPDF(await fixture(), "a");
    await expect(protectPDF(out, "b")).rejects.toThrow(/already/);
  });
});

describe("unlockPDF", () => {
  it("round-trips: unlocks with the right password", async () => {
    const protectedBytes = await protectPDF(await fixture(), "hunter2");
    const open = await unlockPDF(protectedBytes, "hunter2");
    expect(text(open)).not.toContain("/Encrypt");
    const doc = await PDFDocument.load(open);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getTitle()).toBe("Secret plan");
  });

  it("rejects a wrong password", async () => {
    const protectedBytes = await protectPDF(await fixture(), "hunter2");
    await expect(unlockPDF(protectedBytes, "nope")).rejects.toBeInstanceOf(WrongPasswordError);
  });

  it("says so when the file isn't protected", async () => {
    await expect(unlockPDF(await fixture(), "x")).rejects.toThrow(/isn't password protected/);
  });

  it("exports the unsupported error type", () => {
    expect(new UnsupportedEncryptionError().name).toBe("UnsupportedEncryptionError");
  });
});
