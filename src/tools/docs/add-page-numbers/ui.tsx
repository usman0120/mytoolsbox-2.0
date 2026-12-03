"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { loadPdfJs, SAFE_PDF_OPTIONS } from "@/lib/documents/pdfjs";
import { cn } from "@/lib/utils";
import { addPageNumbers, formatLabel, type NumberFormat, type NumberPosition } from "./engine";

const POSITIONS: { id: NumberPosition; label: string }[] = [
  { id: "top-left", label: "Top left" },
  { id: "top-center", label: "Top center" },
  { id: "top-right", label: "Top right" },
  { id: "bottom-left", label: "Bottom left" },
  { id: "bottom-center", label: "Bottom center" },
  { id: "bottom-right", label: "Bottom right" },
];

const FORMATS: { id: NumberFormat; label: string }[] = [
  { id: "number", label: "1" },
  { id: "page", label: "Page 1" },
  { id: "page-of", label: "Page 1 of N" },
];

const previews = new WeakMap<File, Promise<{ thumb?: string; pages: number }>>();
function preview(file: File) {
  let p = previews.get(file);
  if (!p) {
    p = (async () => {
      const pdfjs = await loadPdfJs();
      const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), ...SAFE_PDF_OPTIONS });
      try {
        const doc = await task.promise;
        const page = await doc.getPage(1);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 240 / base.width });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
        return { thumb: blob ? URL.createObjectURL(blob) : undefined, pages: doc.numPages };
      } finally {
        await task.destroy();
      }
    })();
    previews.set(file, p);
  }
  return p;
}

async function sample(): Promise<File> {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let n = 1; n <= 3; n++) doc.addPage([612, 792]).drawText(n === 1 ? "Cover page" : `Chapter ${n - 1}`, { x: 60, y: 700, size: 28, font });
  return new File([(await doc.save()) as BlobPart], "sample-document.pdf", { type: "application/pdf" });
}

const inputClass = "h-9 w-full rounded-md border bg-background px-2 text-sm tabular focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

export function AddPageNumbersEngine() {
  const [position, setPosition] = useState<NumberPosition>("bottom-center");
  const [format, setFormat] = useState<NumberFormat>("number");
  const [start, setStart] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [margin, setMargin] = useState(28);
  const [skipFirst, setSkipFirst] = useState(false);

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, f] of files.entries()) {
      progress(files.length > 1 ? `Numbering file ${i + 1} of ${files.length}…` : "Adding page numbers…");
      const bytes = await addPageNumbers(await f.arrayBuffer(), {
        position,
        format,
        start: Number.isFinite(start) ? Math.trunc(start) : 1,
        fontSize: Math.min(72, Math.max(6, fontSize || 11)),
        margin: Math.min(200, Math.max(8, margin || 28)),
        skipFirst,
      });
      out.push({ name: f.name.replace(/\.pdf$/i, "") + "-numbered.pdf", blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      sample={sample}
      thumbnail={async (f) => (await preview(f)).thumb}
      describe={async (f) => {
        const n = (await preview(f)).pages;
        return `${n} ${n === 1 ? "page" : "pages"}`;
      }}
      actionLabel={(n) => (n === 1 ? "Add page numbers" : `Number ${n} PDFs`)}
      run={run}
      settings={
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Position</legend>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup">
              {POSITIONS.map((p) => (
                <label
                  key={p.id}
                  className={cn(
                    "flex h-9 cursor-pointer items-center justify-center rounded-md border px-1 text-center text-[12px] transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    position === p.id ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)] font-medium" : "hover:border-foreground/30",
                  )}
                >
                  <input type="radio" name="position" className="sr-only" checked={position === p.id} onChange={() => setPosition(p.id)} />
                  {p.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Format</legend>
            <div className="space-y-1.5" role="radiogroup">
              {FORMATS.map((f) => (
                <label
                  key={f.id}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-sm transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                    format === f.id ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)]" : "hover:border-foreground/30",
                  )}
                >
                  <input type="radio" name="format" className="sr-only" checked={format === f.id} onChange={() => setFormat(f.id)} />
                  <span>{f.label}</span>
                  <span className="text-[13px] text-muted-foreground tabular">{formatLabel(f.id, Math.max(1, start), 12)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-3 gap-2">
            <label className="text-[13px] text-muted-foreground">
              Start at
              <input type="number" className={inputClass} value={start} onChange={(e) => setStart(e.target.valueAsNumber)} />
            </label>
            <label className="text-[13px] text-muted-foreground">
              Size (pt)
              <input type="number" min={6} max={72} className={inputClass} value={fontSize} onChange={(e) => setFontSize(e.target.valueAsNumber)} />
            </label>
            <label className="text-[13px] text-muted-foreground">
              Margin (pt)
              <input type="number" min={8} max={200} className={inputClass} value={margin} onChange={(e) => setMargin(e.target.valueAsNumber)} />
            </label>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={skipFirst} onChange={(e) => setSkipFirst(e.target.checked)} className="size-4 accent-[var(--space-strong)]" />
            Skip first page
          </label>
        </div>
      }
    />
  );
}
