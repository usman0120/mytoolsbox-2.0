"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { resizeImage } from "@/tools/media/resize-image/engine";

const SOCIAL_PRESETS = [
  { name: "Instagram square", w: 1080, h: 1080 },
  { name: "Instagram story", w: 1080, h: 1920 },
  { name: "YouTube thumbnail", w: 1280, h: 720 },
  { name: "X / Twitter header", w: 1500, h: 500 },
  { name: "LinkedIn banner", w: 1584, h: 396 },
  { name: "Website icon", w: 32, h: 32 },
];

type Mode = "dimensions" | "percentage" | "presets";
type Fit = "stretch" | "contain" | "cover";

const MODES: { id: Mode; label: string }[] = [
  { id: "dimensions", label: "Pixels" },
  { id: "percentage", label: "Percent" },
  { id: "presets", label: "Presets" },
];

export function ImageResizerEngine() {
  const [mode, setMode] = useState<Mode>("dimensions");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [lockAspect, setLockAspect] = useState(true);
  const [percentage, setPercentage] = useState(50);
  const [preset, setPreset] = useState(0);
  const [fit, setFit] = useState<Fit>("cover");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `Image ${i + 1} of ${files.length}…` : "Resizing…");
      let opts: Parameters<typeof resizeImage>[1];
      if (mode === "percentage") opts = { percentage, maintainAspectRatio: true };
      else if (mode === "presets") opts = { width: SOCIAL_PRESETS[preset].w, height: SOCIAL_PRESETS[preset].h, maintainAspectRatio: false, fitMode: fit };
      else {
        if (!width && !height) throw new Error("Enter a width or a height.");
        opts = { width: width ? parseInt(width, 10) : undefined, height: height ? parseInt(height, 10) : undefined, maintainAspectRatio: lockAspect, fitMode: "stretch" };
      }
      const res = await resizeImage(file, opts);
      if (res.status !== "success" || !res.outputBlob) throw new Error(res.error || `Couldn't resize ${file.name}.`);
      const name = (res.data as { downloadName?: string } | undefined)?.downloadName ?? `${file.name.replace(/\.[^.]+$/, "")}-resized.png`;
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
      describe={(f) =>
        new Promise((resolve) => {
          const url = URL.createObjectURL(f);
          const img = new Image();
          img.onload = () => {
            resolve(`${img.naturalWidth} × ${img.naturalHeight}`);
            URL.revokeObjectURL(url);
          };
          img.onerror = () => resolve(undefined);
          img.src = url;
        })
      }
      actionLabel={(n) => (n === 1 ? "Resize image" : `Resize ${n} images`)}
      run={run}
      settings={
        <>
          <div role="radiogroup" aria-label="Resize by" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                onClick={() => setMode(m.id)}
                className={cn("rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors", mode === m.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {m.label}
              </button>
            ))}
          </div>
          {mode === "dimensions" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="rs-w" className="text-[13px]">Width (px)</Label>
                  <Input id="rs-w" type="number" min={1} value={width} onChange={(e) => setWidth(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="rs-h" className="text-[13px]">Height (px)</Label>
                  <Input id="rs-h" type="number" min={1} value={height} onChange={(e) => setHeight(e.target.value)} />
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
                Keep proportions
              </label>
            </>
          )}
          {mode === "percentage" && (
            <div className="space-y-1.5">
              <Label htmlFor="rs-pct" className="text-[13px]">Scale: {percentage}%</Label>
              <input id="rs-pct" type="range" min={5} max={200} step={5} value={percentage} onChange={(e) => setPercentage(Number(e.target.value))} className="w-full" />
            </div>
          )}
          {mode === "presets" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="rs-preset" className="text-[13px]">Size</Label>
                <select id="rs-preset" value={preset} onChange={(e) => setPreset(Number(e.target.value))} className="h-9 w-full rounded-xl border border-border/50 bg-background px-2 text-sm">
                  {SOCIAL_PRESETS.map((p, i) => (
                    <option key={p.name} value={i}>
                      {p.name} ({p.w} × {p.h})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rs-fit" className="text-[13px]">When the shape differs</Label>
                <select id="rs-fit" value={fit} onChange={(e) => setFit(e.target.value as Fit)} className="h-9 w-full rounded-xl border border-border/50 bg-background px-2 text-sm">
                  <option value="cover">Fill and crop</option>
                  <option value="contain">Fit with padding</option>
                  <option value="stretch">Stretch</option>
                </select>
              </div>
            </>
          )}
        </>
      }
    />
  );
}
