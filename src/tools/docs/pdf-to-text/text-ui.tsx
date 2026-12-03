"use client";

import { FileTool, type FileResult } from "@/components/templates/file-tool";

export async function extractPdfPlainText(file: File): Promise<string> {
  try {
    const { getDocument } = await import("pdfjs-dist");
    const pdf = await getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      pages.push(content.items.map((item: { str?: string }) => item.str || "").join(" "));
    }
    return pages.join("\n\n");
  } catch {
    const text = await file.text();
    const readable = text.replace(/[^\x20-\x7E\x0A\x0D\x09]/g, " ").replace(/\s+/g, " ").trim();
    if (readable.length <= 50) throw new Error("Couldn't find text in this PDF. It may be scanned or encrypted.");
    return readable;
  }
}

export function PDFToTextEngine() {
  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Reading text…");
      const text = await extractPdfPlainText(file);
      out.push({ name: `${file.name.replace(/\.pdf$/i, "")}.txt`, blob: new Blob([text], { type: "text/plain;charset=utf-8" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      maxBytes={50 * 1024 * 1024}
      actionLabel={(n) => (n === 1 ? "Extract text" : `Extract text from ${n} PDFs`)}
      run={run}
    />
  );
}
