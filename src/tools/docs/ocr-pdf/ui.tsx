"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { loadPdfJs, SAFE_PDF_OPTIONS } from "@/lib/documents/pdfjs";
import { buildSearchablePdf, type OcrPage, type OcrWord } from "./engine";

const LANGUAGES = [
  { value: "eng", label: "English" },
  { value: "spa", label: "Spanish" },
  { value: "fra", label: "French" },
  { value: "deu", label: "German" },
  { value: "por", label: "Portuguese" },
  { value: "ita", label: "Italian" },
];

const MAX_PAGES = 100;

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

async function ocrFile(file: File, language: string, progress: (m: string) => void, label: string): Promise<Uint8Array> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), ...SAFE_PDF_OPTIONS });
  let worker: Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>> | undefined;
  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_PAGES) throw new Error(`This PDF has ${doc.numPages} pages. Split it into parts of ${MAX_PAGES} pages or fewer first.`);
    progress(`${label}loading the text recognition engine…`);
    const { createWorker } = await import("tesseract.js");
    let current = "";
    worker = await createWorker(language, 1, {
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") progress(`${label}${current} ${Math.round(m.progress * 100)}%`);
      },
    });
    const pages: OcrPage[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      current = `page ${i} of ${doc.numPages}…`;
      progress(`${label}${current}`);
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 200 / 72 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, viewport }).promise;
      const ret = await worker.recognize(canvas, {}, { blocks: true });
      const words: OcrWord[] = [];
      for (const b of ret.data.blocks ?? [])
        for (const p of b.paragraphs)
          for (const l of p.lines)
            for (const w of l.words) words.push({ text: w.text, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 });
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
      if (!blob) throw new Error("This browser couldn't encode the page images.");
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: base.width, height: base.height, pxWidth: canvas.width, pxHeight: canvas.height, words });
      page.cleanup();
      canvas.width = canvas.height = 0;
    }
    progress(`${label}building the searchable PDF…`);
    return await buildSearchablePdf(pages);
  } finally {
    await worker?.terminate();
    await task.destroy();
  }
}

export function OcrPdfEngine() {
  const [language, setLanguage] = useState("eng");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      const label = files.length > 1 ? `File ${i + 1} of ${files.length}: ` : "";
      const bytes = await ocrFile(file, language, progress, label);
      out.push({ name: file.name.replace(/\.pdf$/i, "") + "-searchable.pdf", blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "scanned PDF", many: "scanned PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      thumbnail={async (f) => (await preview(f)).thumb}
      describe={async (f) => {
        const n = (await preview(f)).pages;
        return `${n} ${n === 1 ? "page" : "pages"}`;
      }}
      actionLabel={(n) => (n === 1 ? "Make searchable" : `Make ${n} PDFs searchable`)}
      run={run}
      settings={
        <div>
          <label htmlFor="ocr-lang" className="mb-2 block text-sm font-semibold">
            Language of the text
          </label>
          <select
            id="ocr-lang"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[13px] leading-snug text-muted-foreground">Pages are recognized on your device. Language data downloads once.</p>
        </div>
      }
    />
  );
}
