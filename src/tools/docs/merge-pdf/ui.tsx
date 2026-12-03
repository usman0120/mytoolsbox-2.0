"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mergePDFs } from "@/tools/docs/merge-pdf/engine";

async function pageCount(file: File): Promise<string | undefined> {
  const { PDFDocument } = await import("pdf-lib");
  const n = (await PDFDocument.load(await file.arrayBuffer())).getPageCount();
  return `${n} ${n === 1 ? "page" : "pages"}`;
}

export function PDFMergerEngine() {
  const [addPageNumbers, setAddPageNumbers] = useState(false);
  const [name, setName] = useState("merged-document.pdf");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    if (files.length < 2) throw new Error("Add at least 2 PDFs to merge.");
    progress("Merging…");
    const fileName = name.trim() || "merged-document.pdf";
    const outputFileName = fileName.toLowerCase().endsWith(".pdf") ? fileName : `${fileName}.pdf`;
    const res = await mergePDFs(files, { outputFileName, addPageNumbers });
    if (res.status !== "success" || !res.outputBlob) throw new Error(res.error ?? "Couldn't merge these PDFs.");
    return [{ name: outputFileName, blob: res.outputBlob }];
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      describe={pageCount}
      actionLabel={(n) => `Merge ${n} PDFs`}
      run={run}
      settings={
        <>
          <div className="space-y-1.5">
            <Label htmlFor="outputName" className="text-[13px] font-medium">File name</Label>
            <Input id="outputName" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={addPageNumbers} onChange={(e) => setAddPageNumbers(e.target.checked)} />
            Add page numbers
          </label>
        </>
      }
    />
  );
}
