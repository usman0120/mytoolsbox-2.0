"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { cn } from "@/lib/utils";
import { extractPdfPages } from "@/lib/documents/pdf-text-extractor";
import { createDocxBlob, createXlsxBlob, createPptxBlob, createTextSlides, type DocxParagraph } from "@/lib/documents/openxml-builder";

type ConversionFormat = "docx" | "xlsx" | "pptx";

const FORMATS: { id: ConversionFormat; label: string; hint: string }[] = [
  { id: "docx", label: "Word", hint: "Editable .docx with paragraphs and headings." },
  { id: "xlsx", label: "Excel", hint: "A .xlsx sheet with one row per line of text." },
  { id: "pptx", label: "PowerPoint", hint: "Text-only .pptx slides. No source layout or images." },
];

export function PDFToOfficeConverterEngine() {
  const [target, setTarget] = useState<ConversionFormat>("docx");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Converting…");
      const base = file.name.replace(/\.pdf$/i, "");
      const pages = await extractPdfPages(file);
      let blob: Blob;
      if (target === "docx") {
        const paragraphs: (string | DocxParagraph)[] = [{ text: base, isHeading: true, fontSize: 36, align: "center" }, { text: "" }];
        for (const p of pages) {
          paragraphs.push({ text: `Page ${p.pageNumber}`, isHeading: true, fontSize: 26, isBold: true });
          for (const line of p.lines) {
            if (!line.trim()) continue;
            const sub = line.length < 50 && (line.endsWith(":") || line === line.toUpperCase());
            paragraphs.push({ text: line, isHeading: sub, fontSize: sub ? 24 : 22, isBold: sub });
          }
          paragraphs.push({ text: "" });
        }
        blob = await createDocxBlob(paragraphs, file.name);
      } else if (target === "xlsx") {
        const rows: (string | number)[][] = [["Page", "Line #", "Extracted Content"]];
        for (const p of pages) p.lines.forEach((line, idx) => line.trim() && rows.push([p.pageNumber, idx + 1, line.trim()]));
        blob = await createXlsxBlob(rows, "Extracted Data");
      } else {
        blob = await createPptxBlob(createTextSlides(pages));
      }
      out.push({ name: `${base}.${target}`, blob });
    }
    return out;
  };

  const current = FORMATS.find((f) => f.id === target)!;

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      actionLabel={(n) => (n === 1 ? `Convert to ${current.label}` : `Convert ${n} PDFs to ${current.label}`)}
      run={run}
      settings={
        <>
          <div role="radiogroup" aria-label="Convert to" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={target === f.id}
                onClick={() => setTarget(f.id)}
                className={cn("rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors", target === f.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {f.label}
              </button>
            ))}
          </div>
          <p className="text-[13px] text-muted-foreground">{current.hint}</p>
        </>
      }
    />
  );
}
