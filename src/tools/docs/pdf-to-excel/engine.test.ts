import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { buildXlsx, extractTable, parseCell, safeSheetNames, type TextItem } from "./engine";

const item = (str: string, x: number, y: number, width = str.length * 5): TextItem => ({ str, x, y, width, height: 10 });

describe("pdf-to-excel engine", () => {
  it("groups items into rows and columns", () => {
    const items = [
      item("Item", 50, 700),
      item("Qty", 200, 700),
      item("Price", 300, 700),
      item("Apple", 50, 680),
      item("3", 200, 680),
      item("1,200.50", 300, 680),
      item("Pear", 50, 660),
      item("12", 200, 660),
      item("0.75", 300, 660),
    ];
    expect(extractTable(items)).toEqual([
      ["Item", "Qty", "Price"],
      ["Apple", 3, 1200.5],
      ["Pear", 12, 0.75],
    ]);
  });

  it("keeps words in one cell and leaves blanks for missing cells", () => {
    const items = [
      item("Name", 50, 700),
      item("Total", 300, 700),
      item("Big", 50, 680),
      item("Co", 70, 680),
      item("5", 300, 680),
      item("Solo", 50, 660),
    ];
    const t = extractTable(items);
    expect(t[1]).toEqual(["Big Co", 5]);
    expect(t[2]).toEqual(["Solo", ""]);
  });

  it("returns nothing for an empty page", () => {
    expect(extractTable([])).toEqual([]);
    expect(extractTable([item(" ", 1, 1)])).toEqual([]);
  });

  it("parses numbers but keeps leading zeros as text", () => {
    expect(parseCell("1,234")).toBe(1234);
    expect(parseCell("-5.5")).toBe(-5.5);
    expect(parseCell("(40)")).toBe("(40)");
    expect(parseCell("00123")).toBe("00123");
    expect(parseCell("abc")).toBe("abc");
  });

  it("makes unique, valid sheet names", () => {
    expect(safeSheetNames(["Page 1", "page 1", "a/b"])).toEqual(["Page 1", "page 1 2", "a b"]);
  });

  it("writes a valid multi-sheet workbook", async () => {
    const bytes = await buildXlsx([
      { name: "Page 1", rows: [["a & b", 1]] },
      { name: "Page 2", rows: [[2]] },
    ]);
    const zip = await JSZip.loadAsync(bytes);
    expect(Object.keys(zip.files)).toContain("xl/worksheets/sheet2.xml");
    const sheet1 = await zip.file("xl/worksheets/sheet1.xml")!.async("string");
    expect(sheet1).toContain("a &amp; b");
    expect(sheet1).toContain("<v>1</v>");
  });
});
