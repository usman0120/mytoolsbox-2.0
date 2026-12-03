/** Pure TS: turns positioned PDF text items into table rows, and rows into a multi-sheet .xlsx. */
import JSZip from "jszip";

export interface TextItem {
  str: string;
  x: number;
  /** Baseline y in PDF space (larger = higher on the page). */
  y: number;
  width: number;
  height: number;
}

export type Cell = string | number;

interface Fragment {
  text: string;
  x0: number;
  x1: number;
}

/** Joins items on one line into fragments; a wide gap starts a new fragment (a new cell). */
function toFragments(line: TextItem[]): Fragment[] {
  const sorted = [...line].sort((a, b) => a.x - b.x);
  const out: Fragment[] = [];
  for (const it of sorted) {
    const text = it.str;
    if (!text.trim()) continue;
    const prev = out[out.length - 1];
    const size = Math.max(it.height, 1);
    if (prev && it.x - prev.x1 < size * 0.9) {
      const gap = it.x - prev.x1;
      prev.text += (gap > size * 0.15 && !prev.text.endsWith(" ") && !text.startsWith(" ") ? " " : "") + text;
      prev.x1 = Math.max(prev.x1, it.x + it.width);
    } else {
      out.push({ text, x0: it.x, x1: it.x + it.width });
    }
  }
  for (const f of out) f.text = f.text.replace(/\s+/g, " ").trim();
  return out;
}

/** Converts "1,234.50", "-12" or "45%" into numbers; keeps IDs with leading zeros as text. */
export function parseCell(text: string): Cell {
  const t = text.trim();
  if (/^-?\(?\d{1,3}(,\d{3})+(\.\d+)?\)?$/.test(t) || /^-?\d+(\.\d+)?$/.test(t)) {
    if (/^-?0\d/.test(t)) return t;
    const neg = t.startsWith("(") || t.startsWith("-");
    const n = Number(t.replace(/[(),-]/g, ""));
    if (Number.isFinite(n) && Math.abs(n) < 1e15) return neg ? -n : n;
  }
  return t;
}

/**
 * Groups text items into rows (by y) and columns (by overlapping x ranges).
 * Returns an empty array when the page has no text.
 */
export function extractTable(items: TextItem[]): Cell[][] {
  const real = items.filter((i) => i.str.trim().length > 0);
  if (!real.length) return [];
  // Rows: sort top to bottom, start a new row when y moves by more than half a line.
  const sorted = [...real].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: TextItem[][] = [];
  let lineY = 0;
  let lineH = 0;
  for (const it of sorted) {
    const h = Math.max(it.height, 1);
    if (lines.length && Math.abs(it.y - lineY) <= Math.max(lineH, h) * 0.5) {
      lines[lines.length - 1].push(it);
    } else {
      lines.push([it]);
      lineY = it.y;
      lineH = h;
    }
  }
  const rows = lines.map(toFragments).filter((r) => r.length > 0);

  // Columns: merge x ranges of fragments from multi-cell rows.
  const ranges = rows
    .filter((r) => r.length > 1)
    .flat()
    .map((f) => [f.x0, f.x1] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  const cols: [number, number][] = [];
  for (const r of ranges) {
    const last = cols[cols.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else cols.push([r[0], r[1]]);
  }
  if (!cols.length) {
    // No multi-cell rows: one column of text lines.
    return rows.map((r) => [r.map((f) => f.text).join(" ")]);
  }
  const colOf = (f: Fragment): number => {
    const mid = (f.x0 + f.x1) / 2;
    let best = 0;
    let bestD = Infinity;
    cols.forEach((c, i) => {
      const d = mid >= c[0] && mid <= c[1] ? 0 : Math.min(Math.abs(mid - c[0]), Math.abs(mid - c[1]));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };
  return rows.map((r) => {
    const cells: Cell[] = Array(cols.length).fill("");
    const texts: string[] = Array(cols.length).fill("");
    for (const f of r) {
      const c = colOf(f);
      texts[c] = texts[c] ? `${texts[c]} ${f.text}` : f.text;
    }
    texts.forEach((t, i) => (cells[i] = t ? parseCell(t) : ""));
    return cells;
  });
}

export interface Sheet {
  name: string;
  rows: Cell[][];
}

const esc = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function colName(c: number): string {
  let name = "";
  c += 1;
  while (c > 0) {
    const rem = (c - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    c = Math.floor((c - 1) / 26);
  }
  return name;
}

/** Excel sheet names: max 31 chars, none of : \ / ? * [ ], unique. */
export function safeSheetNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((n, i) => {
    let base = n.replace(/[:\\/?*[\]]/g, " ").trim().slice(0, 31) || `Sheet${i + 1}`;
    let k = 2;
    while (used.has(base.toLowerCase())) base = `${base.slice(0, 28)} ${k++}`;
    used.add(base.toLowerCase());
    return base;
  });
}

export async function buildXlsx(sheets: Sheet[]): Promise<Uint8Array> {
  const list = sheets.length ? sheets : [{ name: "Sheet1", rows: [] }];
  const names = safeSheetNames(list.map((s) => s.name));
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${list
      .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
      .join("")}</Types>`,
  );
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  );
  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join("")}</Relationships>`,
  );
  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names
      .map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join("")}</sheets></workbook>`,
  );
  list.forEach((sheet, si) => {
    let data = "";
    sheet.rows.forEach((row, r) => {
      let cells = "";
      row.forEach((v, c) => {
        if (v === "" || v === undefined) return;
        const ref = `${colName(c)}${r + 1}`;
        cells += typeof v === "number" && Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`;
      });
      data += `<row r="${r + 1}">${cells}</row>`;
    });
    zip.file(`xl/worksheets/sheet${si + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${data}</sheetData></worksheet>`);
  });
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
