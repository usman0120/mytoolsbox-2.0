"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { buildTablePdf, parseCsvSheet, parseXlsx, type PageSize, type PdfOptions, type Sheet } from "./engine";

const selectClass = "h-10 w-full rounded-lg border bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring";

async function readSheets(file: File): Promise<Sheet[]> {
  if (/\.xls$/i.test(file.name)) throw new Error("Older .xls files aren't supported. Open it in Excel, save it as .xlsx, and try again.");
  if (/\.(csv|tsv|txt)$/i.test(file.name) || file.type === "text/csv") return parseCsvSheet(await file.text(), file.name.replace(/\.[^.]+$/, "").slice(0, 31) || "Sheet1");
  return parseXlsx(await file.arrayBuffer());
}

export function ExcelToPdfEngine() {
  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [orientation, setOrientation] = useState<PdfOptions["orientation"]>("landscape");
  const [repeatHeader, setRepeatHeader] = useState(true);
  const [sheetChoice, setSheetChoice] = useState("all");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}: reading…` : "reading the file…");
      let sheets = await readSheets(file);
      if (sheetChoice !== "all") {
        const n = Number(sheetChoice);
        // Chosen sheet number; fall back to the last sheet when a file has fewer.
        sheets = [sheets[Math.min(n, sheets.length) - 1]];
      }
      if (sheets.every((s) => s.rows.length === 0)) throw new Error(`${file.name} has no data to convert.`);
      progress("building the PDF…");
      const bytes = await buildTablePdf(sheets, { pageSize, orientation, repeatHeader });
      out.push({ name: file.name.replace(/\.[^.]+$/, "") + ".pdf", blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "spreadsheet", many: "spreadsheets" }}
      accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
      multiple
      actionLabel={(n) => (n === 1 ? "Convert to PDF" : `Convert ${n} files`)}
      run={run}
      settings={
        <div className="space-y-4">
          <div>
            <label htmlFor="xl-size" className="mb-2 block text-sm font-semibold">
              Page size
            </label>
            <select id="xl-size" className={selectClass} value={pageSize} onChange={(e) => setPageSize(e.target.value as PageSize)}>
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
            </select>
          </div>
          <div>
            <label htmlFor="xl-orient" className="mb-2 block text-sm font-semibold">
              Orientation
            </label>
            <select id="xl-orient" className={selectClass} value={orientation} onChange={(e) => setOrientation(e.target.value as PdfOptions["orientation"])}>
              <option value="landscape">Landscape (wide sheets)</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
          <div>
            <label htmlFor="xl-sheet" className="mb-2 block text-sm font-semibold">
              Sheets
            </label>
            <select id="xl-sheet" className={selectClass} value={sheetChoice} onChange={(e) => setSheetChoice(e.target.value)}>
              <option value="all">All sheets</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  Sheet {n} only
                </option>
              ))}
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={repeatHeader} onChange={(e) => setRepeatHeader(e.target.checked)} className="accent-[var(--space-strong)]" />
            Repeat the header row on every page
          </label>
        </div>
      }
    />
  );
}
