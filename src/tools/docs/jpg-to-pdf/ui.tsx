"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { cn } from "@/lib/utils";
import { imagesToPDF, type PDFPageSize, type PDFOrientation, type PDFMargin } from "@/tools/docs/jpg-to-pdf/engine";

function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string }[] }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div role="radiogroup" aria-label={label} className="grid gap-1 rounded-lg bg-muted p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            className={cn("rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors", value === o.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ImagesToPDFEngine() {
  const [pageSize, setPageSize] = useState<PDFPageSize>("a4");
  const [orientation, setOrientation] = useState<PDFOrientation>("auto");
  const [margin, setMargin] = useState<PDFMargin>("small");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    progress("Building PDF…");
    const res = await imagesToPDF(files, { pageSize, orientation, margin });
    if (res.status !== "success" || !res.outputBlob) throw new Error(res.error || "Couldn't create the PDF.");
    return [{ name: "images.pdf", blob: res.outputBlob }];
  };

  return (
    <FileTool
      noun={{ one: "image", many: "images" }}
      accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp"
      multiple
      thumbnail={async (f) => URL.createObjectURL(f)}
      actionLabel={(n) => (n === 1 ? "Create PDF" : `Create PDF from ${n} images`)}
      run={run}
      settings={
        <>
          <Segmented<PDFPageSize>
            label="Page size"
            value={pageSize}
            onChange={setPageSize}
            options={[
              { id: "a4", label: "A4" },
              { id: "letter", label: "Letter" },
              { id: "fit", label: "Fit image" },
            ]}
          />
          <Segmented<PDFOrientation>
            label="Orientation"
            value={orientation}
            onChange={setOrientation}
            options={[
              { id: "auto", label: "Auto" },
              { id: "portrait", label: "Portrait" },
              { id: "landscape", label: "Landscape" },
            ]}
          />
          <Segmented<PDFMargin>
            label="Margin"
            value={margin}
            onChange={setMargin}
            options={[
              { id: "none", label: "None" },
              { id: "small", label: "Small" },
              { id: "normal", label: "Normal" },
            ]}
          />
        </>
      }
    />
  );
}
