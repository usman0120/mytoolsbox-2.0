import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import { buildTablePdf, fitColumns, formatCell, parseCsvSheet, parseXlsx } from "./engine";

async function makeXlsx(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "xl/workbook.xml",
    `<workbook xmlns:r="x"><sheets><sheet name="Sales &amp; Co" sheetId="1" r:id="rId1"/><sheet name="Empty" sheetId="2" r:id="rId2"/></sheets></workbook>`,
  );
  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<Relationships><Relationship Id="rId1" Type="t" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="t" Target="worksheets/sheet2.xml"/></Relationships>`,
  );
  zip.file("xl/sharedStrings.xml", `<sst><si><t>Name</t></si><si><r><t>Ann</t></r><r><t xml:space="preserve"> Lee</t></r></si></sst>`);
  zip.file(
    "xl/worksheets/sheet1.xml",
    `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Total</t></is></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2"><v>3</v></c><c r="C2"><v>12.5</v></c></row></sheetData></worksheet>`,
  );
  zip.file("xl/worksheets/sheet2.xml", `<worksheet><sheetData/></worksheet>`);
  return zip.generateAsync({ type: "uint8array" });
}

describe("excel-to-pdf engine", () => {
  it("reads sheets, shared strings, gaps and numbers", async () => {
    const sheets = await parseXlsx(await makeXlsx());
    expect(sheets.map((s) => s.name)).toEqual(["Sales & Co", "Empty"]);
    expect(sheets[0].rows).toEqual([
      ["Name", "", "Total"],
      ["Ann Lee", 3, 12.5],
    ]);
    expect(sheets[1].rows).toEqual([]);
  });

  it("rejects non-workbooks", async () => {
    const zip = new JSZip();
    zip.file("a.txt", "x");
    await expect(parseXlsx(await zip.generateAsync({ type: "uint8array" }))).rejects.toThrow(/valid/);
  });

  it("parses csv", () => {
    expect(parseCsvSheet("a,b\n1,2\n")[0].rows).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("formats numbers and fits columns", () => {
    expect(formatCell(0.1 + 0.2)).toBe("0.3");
    expect(formatCell(5)).toBe("5");
    const w = fitColumns([300, 300], 400);
    expect(w[0] + w[1]).toBeCloseTo(400);
    expect(fitColumns([50, 50], 400)).toEqual([50, 50]);
  });

  it("paginates with a repeated header and respects orientation", async () => {
    const rows = [["H1", "H2"], ...Array.from({ length: 120 }, (_, i) => [`row ${i}`, i])];
    const bytes = await buildTablePdf([{ name: "S", rows }], { pageSize: "letter", orientation: "landscape", repeatHeader: true });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(2);
    expect(doc.getPage(0).getSize()).toEqual({ width: 792, height: 612 });
  });

  it("handles multiple sheets and empty ones", async () => {
    const bytes = await buildTablePdf([
      { name: "A", rows: [["x"]] },
      { name: "B", rows: [] },
    ]);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  });
});
