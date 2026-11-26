"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { loadPdfJs, SAFE_PDF_OPTIONS } from "@/lib/documents/pdfjs";
import { cn } from "@/lib/utils";
import { compressPDF, pdfFromPageImages, type RasterPage } from "./engine";

type Level = "basic" | "recommended" | "smallest";

const LEVELS: { id: Level; title: string; hint: string }[] = [
  { id: "recommended", title: "Recommended", hint: "Rebuilds the file and removes hidden metadata. Text stays sharp and selectable." },
  { id: "smallest", title: "Smallest", hint: "Re-renders pages as images. Best for scans and photos; text is no longer selectable." },
  { id: "basic", title: "Light", hint: "Only tidies the file's structure. Keeps metadata." },
];

/** First-page preview and page count, opened once per file. */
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

/** Renders every page to JPEG at ~110 dpi and rebuilds the PDF from those images. */
async function rasterize(file: File, progress: (m: string) => void, label: string): Promise<Uint8Array> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), ...SAFE_PDF_OPTIONS });
  try {
    const doc = await task.promise;
    const pages: RasterPage[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      progress(`${label}page ${i} of ${doc.numPages}…`);
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 110 / 72 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, viewport }).promise;
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.62));
      if (!blob) throw new Error("This browser couldn't encode the page images.");
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: base.width, height: base.height });
      page.cleanup();
      canvas.width = canvas.height = 0;
    }
    return await pdfFromPageImages(pages);
  } finally {
    await task.destroy();
  }
}

async function sample(): Promise<File> {
  // A two-page "scan": large photographic images, which compress well.
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let n = 0; n < 2; n++) {
    const canvas = document.createElement("canvas");
    canvas.width = 1275;
    canvas.height = 1650;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    g.addColorStop(0, n ? "#e0f2fe" : "#fef3c7");
    g.addColorStop(1, n ? "#0369a1" : "#b45309");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`;
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 3, 3);
    }
    const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    const img = await doc.embedPng(new Uint8Array(await png!.arrayBuffer()));
    const page = doc.addPage([612, 792]);
    page.drawImage(img, { x: 0, y: 0, width: 612, height: 792 });
    page.drawText(`Sample scan, page ${n + 1}`, { x: 60, y: 720, size: 22, font });
  }
  return new File([(await doc.save()) as BlobPart], "sample-scan.pdf", { type: "application/pdf" });
}

export function PDFCompressorEngine() {
  const [level, setLevel] = useState<Level>("recommended");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      const label = files.length > 1 ? `File ${i + 1} of ${files.length}: ` : "";
      const name = file.name.replace(/\.pdf$/i, "") + "-compressed.pdf";
      if (level === "smallest") {
        const bytes = await rasterize(file, progress, label);
        // Never hand back a bigger file: keep the original if rasterizing didn't help.
        out.push({ name, blob: bytes.byteLength < file.size ? new Blob([bytes as BlobPart], { type: "application/pdf" }) : file });
      } else {
        progress(`${label}compressing…`);
        const res = await compressPDF(file, { level: level === "basic" ? "basic" : "recommended", stripMetadata: level !== "basic" });
        if (res.status !== "success" || !res.outputBlob) throw new Error(res.error ?? `Couldn't compress ${file.name}.`);
        out.push({ name, blob: res.outputBlob.size < file.size ? res.outputBlob : file });
      }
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
      actionLabel={(n) => (n === 1 ? "Compress PDF" : `Compress ${n} PDFs`)}
      showSavings
      run={run}
      settings={
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Compression</legend>
          <div className="space-y-2" role="radiogroup">
            {LEVELS.map((l) => (
              <label
                key={l.id}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  level === l.id ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)]" : "hover:border-foreground/30",
                )}
              >
                <input type="radio" name="level" value={l.id} checked={level === l.id} onChange={() => setLevel(l.id)} className="mt-1 accent-[var(--space-strong)]" />
                <span>
                  <span className="block text-sm font-medium">{l.title}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">{l.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      }
    />
  );
}
