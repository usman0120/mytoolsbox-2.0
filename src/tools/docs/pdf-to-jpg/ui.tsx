"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { pdfToImages, renderPageToImage, exportImagesZip } from "@/tools/docs/pdf-to-jpg/engine";

type Format = "image/png" | "image/jpeg";

const FORMATS: { id: Format; label: string }[] = [
  { id: "image/jpeg", label: "JPG" },
  { id: "image/png", label: "PNG" },
];

export function PDFToImagesEngine() {
  const [format, setFormat] = useState<Format>("image/jpeg");
  const [scale, setScale] = useState(2);

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    const ext = format === "image/jpeg" ? "jpg" : "png";
    for (const file of files) {
      const base = file.name.replace(/\.pdf$/i, "");
      const loaded = await pdfToImages(file, format);
      if (loaded.status !== "success" || !loaded.data) throw new Error(loaded.error || `Couldn't open ${file.name}.`);
      const { pdfUrl, totalPages } = loaded.data as { pdfUrl: string; totalPages: number };
      try {
        const images = new Map<number, string>();
        for (let p = 1; p <= totalPages; p++) {
          progress(`Page ${p} of ${totalPages}…`);
          const img = await renderPageToImage(pdfUrl, p, format, scale);
          if (!img) throw new Error(`Couldn't render page ${p}.`);
          images.set(p, img);
        }
        if (totalPages === 1) {
          const blob = await (await fetch(images.get(1)!)).blob();
          out.push({ name: `${base}.${ext}`, blob });
        } else {
          out.push({ name: `${base}-pages.zip`, blob: await exportImagesZip(images, format) });
        }
      } finally {
        URL.revokeObjectURL(pdfUrl);
      }
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      describe={async (f) => {
        const { PDFDocument } = await import("pdf-lib");
        const n = (await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true })).getPageCount();
        return `${n} ${n === 1 ? "page" : "pages"}`;
      }}
      actionLabel={(n) => (n === 1 ? "Convert to images" : `Convert ${n} PDFs to images`)}
      run={run}
      settings={
        <>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Format</p>
            <div role="radiogroup" aria-label="Image format" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={format === f.id}
                  onClick={() => setFormat(f.id)}
                  className={cn("rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors", format === f.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pdf-img-scale" className="text-[13px]">Quality: {scale}x</Label>
            <input id="pdf-img-scale" type="range" min={1} max={4} step={0.5} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full" />
          </div>
          <p className="text-[13px] text-muted-foreground">One page gives one image. Several pages come as a ZIP.</p>
        </>
      }
    />
  );
}
