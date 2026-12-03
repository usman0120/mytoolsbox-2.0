"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { loadPdfJs, SAFE_PDF_OPTIONS } from "@/lib/documents/pdfjs";
import { cn } from "@/lib/utils";
import { buildXlsx, extractTable, type Cell, type Sheet, type TextItem } from "./engine";

type Layout = "pages" | "single";

const LAYOUTS: { id: Layout; title: string; hint: string }[] = [
  { id: "pages", title: "One sheet per page", hint: "Each PDF page becomes its own sheet." },
  { id: "single", title: "One sheet", hint: "All pages stacked in a single sheet." },
];

async function convert(file: File, layout: Layout, progress: (m: string) => void, label: string): Promise<Uint8Array> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), ...SAFE_PDF_OPTIONS });
  try {
    const doc = await task.promise;
    const sheets: Sheet[] = [];
    const all: Cell[][] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      progress(`${label}page ${i} of ${doc.numPages}…`);
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const items: TextItem[] = [];
      for (const it of content.items) {
        if (!("str" in it)) continue;
        items.push({ str: it.str, x: it.transform[4], y: it.transform[5], width: it.width, height: it.height || Math.abs(it.transform[3]) });
      }
      const rows = extractTable(items);
      if (layout === "pages") sheets.push({ name: `Page ${i}`, rows });
      else all.push(...rows);
      page.cleanup();
    }
    const total = layout === "pages" ? sheets.reduce((n, s) => n + s.rows.length, 0) : all.length;
    if (total === 0) throw new Error("No text found. This looks like a scanned PDF; run OCR PDF on it first, then try again.");
    return await buildXlsx(layout === "pages" ? sheets : [{ name: "Sheet1", rows: all }]);
  } finally {
    await task.destroy();
  }
}

export function PdfToExcelEngine() {
  const [layout, setLayout] = useState<Layout>("pages");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      const label = files.length > 1 ? `File ${i + 1} of ${files.length}: ` : "";
      const bytes = await convert(file, layout, progress, label);
      out.push({
        name: file.name.replace(/\.pdf$/i, "") + ".xlsx",
        blob: new Blob([bytes as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
      });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      actionLabel={(n) => (n === 1 ? "Convert to Excel" : `Convert ${n} PDFs`)}
      run={run}
      settings={
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Layout</legend>
          <div className="space-y-2" role="radiogroup">
            {LAYOUTS.map((l) => (
              <label
                key={l.id}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  layout === l.id ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)]" : "hover:border-foreground/30",
                )}
              >
                <input type="radio" name="layout" value={l.id} checked={layout === l.id} onChange={() => setLayout(l.id)} className="mt-1 accent-[var(--space-strong)]" />
                <span>
                  <span className="block text-sm font-medium">{l.title}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">{l.hint}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-[13px] leading-snug text-muted-foreground">Works for PDFs with selectable text. Scans need OCR PDF first.</p>
        </fieldset>
      }
    />
  );
}
