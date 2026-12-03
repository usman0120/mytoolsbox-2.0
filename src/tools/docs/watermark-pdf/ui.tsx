"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Label } from "@/components/ui/label";

export function PDFWatermarkEngine() {
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(30);

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    if (!watermarkText.trim()) throw new Error("Enter the watermark text first.");
    const { PDFDocument, rgb, StandardFonts, degrees } = await import("pdf-lib");
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Adding watermark…");
      const pdfDoc = await PDFDocument.load(await file.arrayBuffer());
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      for (const page of pdfDoc.getPages()) {
        const { width, height } = page.getSize();
        const fontSize = Math.min(width, height) * 0.08;
        const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
        const textHeight = fontSize;
        for (let y = -height; y < height * 2; y += textHeight * 3) {
          for (let x = -width; x < width * 2; x += textWidth * 2) {
            page.drawText(watermarkText, {
              x: x + (y % (textHeight * 6) === 0 ? textWidth / 2 : 0),
              y,
              size: fontSize,
              font,
              color: rgb(0.7, 0.7, 0.7),
              opacity: opacity / 100,
              rotate: degrees(45),
            });
          }
        }
      }
      const bytes = await pdfDoc.save();
      out.push({ name: `watermarked-${file.name}`, blob: new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      maxBytes={30 * 1024 * 1024}
      actionLabel={(n) => (n === 1 ? "Add watermark" : `Add watermark to ${n} PDFs`)}
      run={run}
      settings={
        <>
          <div className="space-y-1.5">
            <Label htmlFor="wm-text" className="text-[13px]">Watermark text</Label>
            <input
              id="wm-text"
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="e.g. CONFIDENTIAL, DRAFT, SAMPLE"
              className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wm-opacity" className="text-[13px]">Opacity: {opacity}%</Label>
            <input id="wm-opacity" type="range" min={5} max={80} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" />
          </div>
        </>
      }
    />
  );
}
