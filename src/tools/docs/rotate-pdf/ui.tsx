"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";
import { extractPdfPages } from "@/lib/documents/pdf-text-extractor";
import { createDocxBlob } from "@/lib/documents/openxml-builder";

type QuickTool = "compress" | "watermark" | "rotate" | "word" | "text";

const OPS: { id: QuickTool; label: string; action: string }[] = [
  { id: "rotate", label: "Rotate pages", action: "Rotate PDF" },
  { id: "compress", label: "Compress", action: "Compress PDF" },
  { id: "watermark", label: "Watermark", action: "Add watermark" },
  { id: "word", label: "To Word", action: "Convert to Word" },
  { id: "text", label: "Extract text", action: "Extract text" },
];

const ANGLES: { deg: 90 | 180 | 270; label: string }[] = [
  { deg: 90, label: "90° right" },
  { deg: 180, label: "180°" },
  { deg: 270, label: "90° left" },
];

const baseName = (f: File) => f.name.replace(/\.[^.]+$/, "");
const choice = (on: boolean) => cn("rounded-lg border p-2 text-[13px] font-medium", on ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)]" : "hover:border-foreground/30");

export function RotatePdfEngine({ initialTool = "rotate" }: { initialTool?: QuickTool } = {}) {
  const [activeTool, setActiveTool] = useState<QuickTool>(initialTool);
  const [compressLevel, setCompressLevel] = useState<"recommended" | "extreme">("recommended");
  const [watermarkText, setWatermarkText] = useState("DRAFT");
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.2);
  const [rotationAngle, setRotationAngle] = useState<90 | 180 | 270>(90);

  const runOne = async (file: File): Promise<FileResult> => {
    const pdfOut = async (pdf: PDFDocument, suffix: string, opts?: Parameters<PDFDocument["save"]>[0]): Promise<FileResult> => ({
      name: `${baseName(file)}_${suffix}.pdf`,
      blob: new Blob([(await pdf.save(opts)) as BlobPart], { type: "application/pdf" }),
    });
    if (activeTool === "word" || activeTool === "text") {
      const pages = await extractPdfPages(file);
      if (activeTool === "text") {
        const text = pages.map((p) => `--- PAGE ${p.pageNumber} ---\n\n${p.text}`).join("\n\n");
        return { name: `${baseName(file)}.txt`, blob: new Blob([text], { type: "text/plain;charset=utf-8" }) };
      }
      const paragraphs: string[] = [];
      pages.forEach((p) => {
        paragraphs.push(`## Page ${p.pageNumber}`);
        p.lines.forEach((line) => line.trim() && paragraphs.push(line));
        paragraphs.push("");
      });
      return { name: `${baseName(file)}.docx`, blob: await createDocxBlob(paragraphs, baseName(file)) };
    }
    const pdf = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
    if (activeTool === "compress") {
      if (compressLevel === "extreme") {
        pdf.setTitle("");
        pdf.setAuthor("");
        pdf.setSubject("");
        pdf.setKeywords([]);
        pdf.setProducer("");
        pdf.setCreator("");
      }
      const res = await pdfOut(pdf, "compressed", { useObjectStreams: true, addDefaultPage: false });
      return res.blob.size < file.size ? res : { name: res.name, blob: file };
    }
    if (activeTool === "watermark") {
      const font = await pdf.embedFont(StandardFonts.HelveticaBold);
      for (const page of pdf.getPages()) {
        const { width, height } = page.getSize();
        const fontSize = Math.min(width, height) * 0.12;
        const textWidth = font.widthOfTextAtSize(watermarkText, fontSize);
        page.drawText(watermarkText, {
          x: (width - textWidth) / 2,
          y: height / 2 - fontSize / 4,
          size: fontSize,
          font,
          color: rgb(0.8, 0.2, 0.2),
          opacity: watermarkOpacity,
          rotate: degrees(45),
        });
      }
      return pdfOut(pdf, "watermarked");
    }
    for (const page of pdf.getPages()) page.setRotation(degrees((page.getRotation().angle + rotationAngle) % 360));
    return pdfOut(pdf, "rotated");
  };

  const op = OPS.find((o) => o.id === activeTool)!;

  return (
    <FileTool
      key={activeTool}
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      describe={async (f) => {
        const n = (await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true })).getPageCount();
        return `${n} ${n === 1 ? "page" : "pages"}`;
      }}
      actionLabel={(n) => (n === 1 ? op.action : `${op.action} (${n} files)`)}
      showSavings={activeTool === "compress"}
      run={async (files, progress) => {
        const out: FileResult[] = [];
        for (const [i, f] of files.entries()) {
          progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Working…");
          out.push(await runOne(f));
        }
        return out;
      }}
      settings={
        <>
          <div role="radiogroup" aria-label="Operation" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
            {OPS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={activeTool === o.id}
                onClick={() => setActiveTool(o.id)}
                className={cn("rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors", activeTool === o.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {o.label}
              </button>
            ))}
          </div>
          {activeTool === "rotate" && (
            <div role="radiogroup" aria-label="Rotation" className="grid grid-cols-3 gap-2">
              {ANGLES.map((r) => (
                <button key={r.deg} type="button" role="radio" aria-checked={rotationAngle === r.deg} onClick={() => setRotationAngle(r.deg)} className={choice(rotationAngle === r.deg)}>
                  {r.label}
                </button>
              ))}
            </div>
          )}
          {activeTool === "compress" && (
            <div role="radiogroup" aria-label="Compression" className="grid grid-cols-2 gap-2">
              {(["recommended", "extreme"] as const).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={compressLevel === l} onClick={() => setCompressLevel(l)} className={choice(compressLevel === l)}>
                  {l === "recommended" ? "Standard" : "Also strip metadata"}
                </button>
              ))}
            </div>
          )}
          {activeTool === "watermark" && (
            <>
              <div className="space-y-1">
                <Label htmlFor="rot-wm" className="text-[13px]">Watermark text</Label>
                <Input id="rot-wm" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rot-op" className="text-[13px]">Opacity: {Math.round(watermarkOpacity * 100)}%</Label>
                <input id="rot-op" type="range" min={0.05} max={0.8} step={0.05} value={watermarkOpacity} onChange={(e) => setWatermarkOpacity(parseFloat(e.target.value))} className="w-full" />
              </div>
            </>
          )}
        </>
      }
    />
  );
}
