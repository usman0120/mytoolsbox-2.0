"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { compressImage } from "@/tools/media/compress-image/engine";

type Format = "image/webp" | "image/jpeg" | "image/png";

const FORMATS: { id: Format; label: string }[] = [
  { id: "image/webp", label: "WebP" },
  { id: "image/jpeg", label: "JPEG" },
  { id: "image/png", label: "PNG" },
];

export function ImageCompressorEngine() {
  const [quality, setQuality] = useState(75);
  const [format, setFormat] = useState<Format>("image/webp");
  const [maxDimension, setMaxDimension] = useState(1920);

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `Image ${i + 1} of ${files.length}…` : "Compressing…");
      const res = await compressImage(file, { quality: quality / 100, maxWidth: maxDimension, maxHeight: maxDimension, format });
      if (res.status !== "success" || !res.outputBlob) throw new Error(res.error || `Couldn't compress ${file.name}.`);
      const name = (res.data as { downloadName?: string } | undefined)?.downloadName ?? `${file.name.replace(/\.[^.]+$/, "")}_compressed`;
      // Never hand back a bigger file.
      out.push(res.outputBlob.size < file.size ? { name, blob: res.outputBlob } : { name: file.name, blob: file });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "image", many: "images" }}
      accept="image/jpeg,image/png,image/webp,image/avif"
      multiple
      thumbnail={async (f) => URL.createObjectURL(f)}
      actionLabel={(n) => (n === 1 ? "Compress image" : `Compress ${n} images`)}
      showSavings
      run={run}
      settings={
        <>
          <div className="space-y-1.5">
            <Label htmlFor="ci-quality" className="text-[13px]">Quality: {quality}%</Label>
            <input id="ci-quality" type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Format</p>
            <div role="radiogroup" aria-label="Output format" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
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
            <Label htmlFor="ci-dim" className="text-[13px]">Largest side</Label>
            <select id="ci-dim" value={maxDimension} onChange={(e) => setMaxDimension(Number(e.target.value))} className="h-9 w-full rounded-xl border border-border/50 bg-background px-2 text-sm">
              <option value={4096}>Up to 4096 px</option>
              <option value={1920}>1920 px (Full HD)</option>
              <option value={1280}>1280 px (HD)</option>
              <option value={800}>800 px (web)</option>
            </select>
          </div>
        </>
      }
    />
  );
}
