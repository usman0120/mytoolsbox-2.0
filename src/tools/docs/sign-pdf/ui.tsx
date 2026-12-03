"use client";

import { useRef, useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PDFSignEngine() {
  const [signatureText, setSignatureText] = useState("");
  const [signatureMode, setSignatureMode] = useState<"text" | "draw">("text");
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);

  const point = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    const t = "touches" in e ? e.touches[0] : e;
    return { x: (t.clientX - rect.left) * sx, y: (t.clientY - rect.top) * sy };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    setIsDrawing(true);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    const p = point(e, canvas);
    ctx.moveTo(p.x, p.y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const p = point(e, canvas);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    setHasDrawing(true);
  };

  const clearDrawing = () => {
    const canvas = drawCanvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
  };

  const run = async (files: File[]): Promise<FileResult[]> => {
    if (signatureMode === "text" && !signatureText.trim()) throw new Error("Type your signature first.");
    if (signatureMode === "draw" && !hasDrawing) throw new Error("Draw your signature first.");
    const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
    const out: FileResult[] = [];
    for (const file of files) {
      const pdfDoc = await PDFDocument.load(await file.arrayBuffer());
      const pages = pdfDoc.getPages();
      const lastPage = pages[pages.length - 1];
      const { width } = lastPage.getSize();
      if (signatureMode === "text") {
        const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
        lastPage.drawText(signatureText, { x: width - 200, y: 50, size: 16, font: bold, color: rgb(0, 0, 0.5) });
        lastPage.drawText(new Date().toLocaleDateString(), { x: width - 200, y: 35, size: 10, font: regular, color: rgb(0.4, 0.4, 0.4) });
      } else {
        const dataUrl = drawCanvasRef.current?.toDataURL("image/png");
        if (dataUrl) {
          const bytes = Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
          lastPage.drawImage(await pdfDoc.embedPng(bytes), { x: width - 220, y: 20, width: 200, height: 60 });
        }
      }
      const saved = await pdfDoc.save();
      out.push({ name: `signed-${file.name}`, blob: new Blob([saved as unknown as BlobPart], { type: "application/pdf" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      maxBytes={30 * 1024 * 1024}
      actionLabel={() => "Sign PDF"}
      run={run}
      settings={
        <>
          <div role="radiogroup" aria-label="Signature type" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            {(["text", "draw"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={signatureMode === m}
                onClick={() => setSignatureMode(m)}
                className={cn("rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors", signatureMode === m ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {m === "text" ? "Type" : "Draw"}
              </button>
            ))}
          </div>
          {signatureMode === "text" ? (
            <input
              type="text"
              aria-label="Signature text"
              value={signatureText}
              onChange={(e) => setSignatureText(e.target.value)}
              placeholder="Type your signature"
              className="w-full rounded-xl border border-border/50 bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          ) : (
            <div className="space-y-2">
              <canvas
                ref={drawCanvasRef}
                width={400}
                height={120}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={() => setIsDrawing(false)}
                onMouseLeave={() => setIsDrawing(false)}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={() => setIsDrawing(false)}
                aria-label="Signature drawing canvas"
                className="w-full cursor-crosshair touch-none rounded-lg border border-border/50 bg-white"
              />
              <Button variant="ghost" size="sm" onClick={clearDrawing} className="text-[13px]">Clear</Button>
            </div>
          )}
          <p className="text-[13px] text-muted-foreground">The signature goes at the bottom right of the last page.</p>
        </>
      }
    />
  );
}
