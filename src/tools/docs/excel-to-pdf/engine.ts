/** Pure TS (no DOM): reads .xlsx / .csv into rows and lays them out as PDF table pages with pdf-lib. */
import JSZip from "jszip";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { parseCsvText } from "@/tools/docs/csv-to-excel/engine";

export type Cell = string | number;
export interface Sheet {
  name: string;
  rows: Cell[][];
}

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");

/** Concatenates every <t> text run inside an XML fragment (rich text, inline strings). */
function textRuns(xml: string): string {
  let out = "";
  for (const m of xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) out += m[1];
  return unescapeXml(out);
}

function colIndex(ref: string): number {
  const letters = /^[A-Z]+/i.exec(ref)?.[0].toUpperCase() ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export async function parseXlsx(data: ArrayBuffer | Uint8Array): Promise<Sheet[]> {
  const zip = await JSZip.loadAsync(data);
  const read = async (p: string) => (await zip.file(p)?.async("string")) ?? "";
  const workbook = await read("xl/workbook.xml");
  if (!workbook) throw new Error("This doesn't look like a valid .xlsx file.");
  const rels = await read("xl/_rels/workbook.xml.rels");
  const relTargets = new Map<string, string>();
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /\bId="([^"]*)"/.exec(m[0])?.[1];
    const target = /\bTarget="([^"]*)"/.exec(m[0])?.[1];
    if (id && target) relTargets.set(id, target.startsWith("/") ? target.slice(1) : `xl/${target}`);
  }
  const shared: string[] = [];
  for (const m of (await read("xl/sharedStrings.xml")).matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) shared.push(textRuns(m[1]));

  const sheets: Sheet[] = [];
  let idx = 0;
  for (const m of workbook.matchAll(/<sheet\b[^>]*>/g)) {
    idx++;
    const name = unescapeXml(/\bname="([^"]*)"/.exec(m[0])?.[1] ?? `Sheet${idx}`);
    const rid = /\br:id="([^"]*)"/.exec(m[0])?.[1];
    const path = (rid && relTargets.get(rid)) || `xl/worksheets/sheet${idx}.xml`;
    const xml = await read(path);
    const rows: Cell[][] = [];
    let maxRow = -1;
    for (const rm of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const rowNum = Number(/\br="(\d+)"/.exec(rm[1])?.[1] ?? maxRow + 2) - 1;
      const cells: Cell[] = [];
      for (const cm of (rm[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cm[1];
        const ref = /\br="([A-Z]+\d+)"/i.exec(attrs)?.[1];
        const type = /\bt="([^"]*)"/.exec(attrs)?.[1];
        const body = cm[2] ?? "";
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
        let value: Cell = "";
        if (type === "s") value = shared[Number(v)] ?? "";
        else if (type === "inlineStr") value = textRuns(body);
        else if (type === "b") value = v === "1" ? "TRUE" : "FALSE";
        else if (v !== undefined) {
          const num = Number(v);
          value = type === "str" || type === "e" || !Number.isFinite(num) ? unescapeXml(v) : num;
        }
        const c = ref ? colIndex(ref) : cells.length;
        while (cells.length < c) cells.push("");
        cells[c] = value;
      }
      while (rows.length < rowNum) rows.push([]);
      rows[rowNum] = cells;
      maxRow = rowNum;
    }
    sheets.push({ name, rows: trimEmpty(rows) });
  }
  if (!sheets.length) throw new Error("No sheets found in this workbook.");
  return sheets;
}

function trimEmpty(rows: Cell[][]): Cell[][] {
  const isBlank = (r: Cell[]) => r.every((c) => c === "");
  let end = rows.length;
  while (end > 0 && isBlank(rows[end - 1])) end--;
  return rows.slice(0, end);
}

export function parseCsvSheet(text: string, name = "Sheet1"): Sheet[] {
  return [{ name, rows: parseCsvText(text) }];
}

export function formatCell(v: Cell): string {
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(12)));
  return v;
}

export const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;
export type PageSize = keyof typeof PAGE_SIZES;

export interface PdfOptions {
  pageSize: PageSize;
  orientation: "portrait" | "landscape";
  repeatHeader: boolean;
}

export const DEFAULT_OPTIONS: PdfOptions = { pageSize: "a4", orientation: "portrait", repeatHeader: true };

const MARGIN = 36;
const MAX_COL = 220;
const MIN_COL = 24;
const PAD = 4;

/** Keeps characters Helvetica can encode; replaces the rest with "?". */
export function toWinAnsi(text: string, supported: ReadonlySet<number>): string {
  let out = "";
  for (const ch of text.replace(/\s+/g, " ")) {
    const cp = ch.codePointAt(0)!;
    out += supported.has(cp) ? ch : "?";
  }
  return out;
}

export function truncateToWidth(text: string, font: PDFFont, size: number, width: number): string {
  if (font.widthOfTextAtSize(text, size) <= width) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (font.widthOfTextAtSize(text.slice(0, mid) + "...", size) <= width) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? text.slice(0, lo) + "..." : "";
}

/** Column widths that sum to at most `usable`, scaled down proportionally when needed. */
export function fitColumns(natural: number[], usable: number): number[] {
  const total = natural.reduce((a, b) => a + b, 0);
  if (total <= usable) return natural;
  const scale = usable / total;
  return natural.map((w) => Math.max(w * scale, Math.min(MIN_COL, usable / natural.length)));
}

export async function buildTablePdf(sheets: Sheet[], options: PdfOptions = DEFAULT_OPTIONS): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const supported = new Set(font.getCharacterSet());
  const [w0, h0] = PAGE_SIZES[options.pageSize];
  const [pw, ph] = options.orientation === "landscape" ? [h0, w0] : [w0, h0];
  const usable = pw - MARGIN * 2;
  const showTitles = sheets.length > 1;

  for (const sheet of sheets) {
    const strRows = sheet.rows.map((r) => r.map((c) => toWinAnsi(formatCell(c), supported)));
    const nCols = Math.max(1, ...strRows.map((r) => r.length));
    let size = 9;
    const naturalAt = (s: number) =>
      Array.from({ length: nCols }, (_, c) => {
        let w = 0;
        for (const r of strRows) w = Math.max(w, font.widthOfTextAtSize(r[c] ?? "", s));
        return Math.min(Math.max(w + PAD * 2, MIN_COL), MAX_COL);
      });
    let natural = naturalAt(size);
    // Shrink the font (down to 6pt) before squeezing columns.
    while (natural.reduce((a, b) => a + b, 0) > usable && size > 6) {
      size -= 0.5;
      natural = naturalAt(size);
    }
    const widths = fitColumns(natural, usable);
    const rowH = size * 1.7;

    let page = doc.addPage([pw, ph]);
    let y = ph - MARGIN;
    if (showTitles) {
      page.drawText(toWinAnsi(sheet.name, supported), { x: MARGIN, y: y - 12, size: 13, font: bold, color: rgb(0.1, 0.1, 0.1) });
      y -= 26;
    }
    const drawRow = (cells: Cell[], strs: string[], isHeader: boolean, shade: boolean) => {
      if (isHeader) page.drawRectangle({ x: MARGIN, y: y - rowH, width: widths.reduce((a, b) => a + b, 0), height: rowH, color: rgb(0.9, 0.92, 0.95) });
      else if (shade) page.drawRectangle({ x: MARGIN, y: y - rowH, width: widths.reduce((a, b) => a + b, 0), height: rowH, color: rgb(0.97, 0.97, 0.98) });
      let x = MARGIN;
      for (let c = 0; c < nCols; c++) {
        const f = isHeader ? bold : font;
        const text = truncateToWidth(strs[c] ?? "", f, size, widths[c] - PAD * 2);
        if (text) {
          const tw = f.widthOfTextAtSize(text, size);
          const right = typeof cells[c] === "number";
          page.drawText(text, { x: right ? x + widths[c] - PAD - tw : x + PAD, y: y - rowH + size * 0.5, size, font: f, color: rgb(0.1, 0.1, 0.1) });
        }
        x += widths[c];
      }
      page.drawLine({ start: { x: MARGIN, y: y - rowH }, end: { x: MARGIN + widths.reduce((a, b) => a + b, 0), y: y - rowH }, thickness: 0.4, color: rgb(0.8, 0.8, 0.82) });
      y -= rowH;
    };

    const header = sheet.rows[0];
    if (!header) {
      page.drawText("(empty sheet)", { x: MARGIN, y: y - 12, size: 10, font, color: rgb(0.4, 0.4, 0.4) });
      continue;
    }
    drawRow(header, strRows[0], true, false);
    for (let r = 1; r < sheet.rows.length; r++) {
      if (y - rowH < MARGIN) {
        page = doc.addPage([pw, ph]);
        y = ph - MARGIN;
        if (options.repeatHeader) drawRow(header, strRows[0], true, false);
      }
      drawRow(sheet.rows[r], strRows[r], false, r % 2 === 0);
    }
  }
  return doc.save();
}
