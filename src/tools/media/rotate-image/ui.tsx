"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { rotateImage, type FlipDirection } from "@/tools/media/rotate-image/engine";

const TURNS = [
  { deg: 0, label: "None" },
  { deg: 90, label: "90° right" },
  { deg: 180, label: "180°" },
  { deg: 270, label: "90° left" },
];

const FLIPS: { id: FlipDirection; label: string }[] = [
  { id: "none", label: "None" },
  { id: "horizontal", label: "Left-right" },
  { id: "vertical", label: "Up-down" },
  { id: "both", label: "Both" },
];

const choice = (on: boolean) =>
  cn("rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors", on ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground");

export function ImageRotatorEngine() {
  const [angle, setAngle] = useState(90);
  const [flip, setFlip] = useState<FlipDirection>("none");
  const [transparent, setTransparent] = useState(true);
  const [bgColor, setBgColor] = useState("#ffffff");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `Image ${i + 1} of ${files.length}…` : "Rotating…");
      const res = await rotateImage(file, { angle, flip, backgroundColor: transparent ? "transparent" : bgColor });
      if (res.status !== "success" || !res.outputBlob) throw new Error(res.error || `Couldn't rotate ${file.name}.`);
      const name = (res.data as { downloadName?: string } | undefined)?.downloadName ?? `${file.name.replace(/\.[^.]+$/, "")}-rotated.png`;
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
      actionLabel={(n) => (n === 1 ? "Rotate image" : `Rotate ${n} images`)}
      run={run}
      settings={
        <>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Turn</p>
            <div role="radiogroup" aria-label="Turn" className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
              {TURNS.map((t) => (
                <button key={t.deg} type="button" role="radio" aria-checked={angle === t.deg} onClick={() => setAngle(t.deg)} className={choice(angle === t.deg)}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rot-angle" className="text-[13px]">Fine angle: {angle}°</Label>
            <input id="rot-angle" type="range" min={0} max={359} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Flip</p>
            <div role="radiogroup" aria-label="Flip" className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
              {FLIPS.map((f) => (
                <button key={f.id} type="button" role="radio" aria-checked={flip === f.id} onClick={() => setFlip(f.id)} className={choice(flip === f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />
              Transparent corners
            </label>
            {!transparent && <input type="color" aria-label="Corner color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-10 rounded border" />}
          </div>
        </>
      }
    />
  );
}
