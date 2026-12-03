"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { convertImage, type ConvertOptions } from "@/tools/media/convert-image/engine";

const FORMAT_OPTIONS: { id: ConvertOptions["format"]; label: string; desc: string; ext: string }[] = [
  { id: "png", label: "PNG", desc: "Lossless, keeps transparency", ext: "png" },
  { id: "webp", label: "WebP", desc: "Small files, modern browsers", ext: "webp" },
  { id: "jpeg", label: "JPEG", desc: "Works everywhere", ext: "jpg" },
  { id: "bmp", label: "BMP", desc: "Uncompressed bitmap", ext: "bmp" },
  { id: "ico", label: "ICO", desc: "Website icon (256 x 256)", ext: "ico" },
];

export function ImageConverterEngine() {
  const [target, setTarget] = useState<ConvertOptions["format"]>("webp");
  const [quality, setQuality] = useState(90);
  const [bgColor, setBgColor] = useState("#ffffff");

  const current = FORMAT_OPTIONS.find((f) => f.id === target)!;
  const lossy = target === "jpeg" || target === "webp";
  const opaque = target === "jpeg" || target === "bmp";

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `Image ${i + 1} of ${files.length}…` : "Converting…");
      const res = await convertImage(file, { format: target, quality: quality / 100, backgroundColor: bgColor });
      if (res.status !== "success" || !res.outputBlob) throw new Error(res.error || `Couldn't convert ${file.name}.`);
      const name = (res.data as { downloadName?: string } | undefined)?.downloadName ?? `${file.name.replace(/\.[^.]+$/, "")}.${current.ext}`;
      out.push({ name, blob: res.outputBlob });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "image", many: "images" }}
      accept="image/*"
      multiple
      thumbnail={async (f) => URL.createObjectURL(f)}
      actionLabel={(n) => (n === 1 ? `Convert to ${current.label}` : `Convert ${n} images to ${current.label}`)}
      run={run}
      settings={
        <>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Convert to</legend>
            <div role="radiogroup" className="space-y-2">
              {FORMAT_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={target === f.id}
                  onClick={() => setTarget(f.id)}
                  className={cn("w-full rounded-lg border p-2.5 text-left transition-colors", target === f.id ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)]" : "hover:border-foreground/30")}
                >
                  <span className="block text-sm font-medium">{f.label}</span>
                  <span className="block text-[13px] text-muted-foreground">{f.desc}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {lossy && (
            <div className="space-y-1.5">
              <Label htmlFor="conv-quality" className="text-[13px]">Quality: {quality}%</Label>
              <input id="conv-quality" type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" />
            </div>
          )}
          {opaque && (
            <div className="flex items-center gap-2">
              <Label htmlFor="conv-bg" className="text-[13px]">Background for transparent areas</Label>
              <input id="conv-bg" type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-10 rounded border" />
            </div>
          )}
        </>
      }
    />
  );
}
