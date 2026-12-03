"use client";

import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { extractPdfPages } from "@/lib/documents/pdf-text-extractor";
import { createPptxBlob, createTextSlides } from "@/lib/documents/openxml-builder";

export function PDFToPPTConverterEngine() {
  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Making slides…");
      const slides = createTextSlides(await extractPdfPages(file));
      out.push({ name: `${file.name.replace(/\.pdf$/i, "")}.pptx`, blob: await createPptxBlob(slides) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      actionLabel={(n) => (n === 1 ? "Convert to PowerPoint" : `Convert ${n} PDFs`)}
      run={run}
      settings={<p className="text-[13px] text-muted-foreground">Text is split across 16:9 slides. Layouts and images are not kept, and scanned pages need OCR first.</p>}
    />
  );
}
