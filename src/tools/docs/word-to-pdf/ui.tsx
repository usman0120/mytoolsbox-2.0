"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { cn } from "@/lib/utils";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { parseDocxText } from "@/lib/documents/openxml-builder";

async function buildPdf(file: File, fontSize: number): Promise<Blob> {
    let rawText = "";

    if (file.name.toLowerCase().endsWith(".docx")) {
      // Parse genuine OpenXML DOCX archive
      rawText = await parseDocxText(file);
    } else {
      // Fallback for .txt or plain documents
      rawText = await file.text();
    }

    if (!rawText.trim()) {
      throw new Error("The document does not contain readable text.");
    }

    // Generate PDF
    const pdf = await PDFDocument.create();
    const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

    const margin = 54; // 0.75 inch
    const pageWidth = 595.28; // A4
    const pageHeight = 841.89;
    const maxWidth = pageWidth - margin * 2;
    const lineHeight = fontSize * 1.5;

    let currentPage = pdf.addPage([pageWidth, pageHeight]);
    let currentY = pageHeight - margin;

    const paragraphs = rawText.split("\n");

    // Text wrapping helper
    const wrapText = (text: string, font: typeof fontRegular, size: number): string[] => {
      const words = text.split(/\s+/);
      const lines: string[] = [];
      let cur = "";

      for (const w of words) {
        const candidate = cur ? `${cur} ${w}` : w;
        const width = font.widthOfTextAtSize(candidate, size);
        if (width > maxWidth && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = candidate;
        }
      }
      if (cur) lines.push(cur);
      return lines.length > 0 ? lines : [""];
    };

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) {
        currentY -= lineHeight * 0.75;
        continue;
      }

      const isHeading =
        trimmed.length < 80 &&
        (trimmed === trimmed.toUpperCase() || /^#{1,3}\s/.test(trimmed) || /^[A-Z0-9\s.,]{3,40}:$/.test(trimmed));

      const font = isHeading ? fontBold : fontRegular;
      const currentSize = isHeading ? fontSize + 3 : fontSize;
      const cleanText = trimmed.replace(/^#{1,3}\s/, "");
      const lines = wrapText(cleanText, font, currentSize);

      for (const line of lines) {
        if (currentY < margin + lineHeight) {
          currentPage = pdf.addPage([pageWidth, pageHeight]);
          currentY = pageHeight - margin;
        }

        currentPage.drawText(line, {
          x: margin,
          y: currentY,
          size: currentSize,
          font,
          color: isHeading ? rgb(0.1, 0.2, 0.35) : rgb(0.15, 0.15, 0.15),
        });

        currentY -= lineHeight;
      }

      currentY -= 4; // Paragraph spacing
    }

    const total = pdf.getPageCount();

    // Add page numbers
    const pages = pdf.getPages();
    pages.forEach((p, idx) => {
      const numText = `Page ${idx + 1} of ${total}`;
      const numWidth = fontRegular.widthOfTextAtSize(numText, 9);
      p.drawText(numText, {
        x: (pageWidth - numWidth) / 2,
        y: 25,
        size: 9,
        font: fontRegular,
        color: rgb(0.4, 0.4, 0.4),
      });
    });

    const bytes = await pdf.save({ useObjectStreams: true });
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

export function WordToPDFConverterEngine() {
  const [fontSize, setFontSize] = useState(11);

  return (
    <FileTool
      noun={{ one: "Word document", many: "Word documents" }}
      accept=".docx,.doc,.txt,.rtf"
      multiple
      actionLabel={(n) => (n === 1 ? "Convert to PDF" : `Convert ${n} files to PDF`)}
      run={async (files, progress): Promise<FileResult[]> => {
        const out: FileResult[] = [];
        for (const [i, f] of files.entries()) {
          progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Converting…");
          out.push({ name: `${f.name.replace(/\.(docx?|odt|txt|rtf)$/i, "")}.pdf`, blob: await buildPdf(f, fontSize) });
        }
        return out;
      }}
      settings={
        <div>
          <p className="mb-1.5 text-sm font-semibold">Font size</p>
          <div role="radiogroup" aria-label="Font size" className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1">
            {[10, 11, 12, 14].map((size) => (
              <button
                key={size}
                type="button"
                role="radio"
                aria-checked={fontSize === size}
                onClick={() => setFontSize(size)}
                className={cn("rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors", fontSize === size ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {size} pt
              </button>
            ))}
          </div>
        </div>
      }
    />
  );
}
