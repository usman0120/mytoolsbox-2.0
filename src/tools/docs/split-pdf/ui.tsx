"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { splitPDF, extractAllPages, type SplitRange } from "@/tools/docs/split-pdf/engine";

type Mode = "range" | "custom" | "all";

const MODES: { id: Mode; label: string }[] = [
  { id: "range", label: "Single range" },
  { id: "custom", label: "Custom ranges" },
  { id: "all", label: "Every page" },
];

async function countPages(file: File): Promise<number> {
  const { PDFDocument } = await import("pdf-lib");
  return (await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true })).getPageCount();
}

function parseCustomRanges(input: string, maxPages: number): SplitRange[] {
  const parsed: SplitRange[] = [];
  for (const part of input.split(",").map((p) => p.trim()).filter(Boolean)) {
    if (part.includes("-")) {
      const [s, e] = part.split("-").map((x) => parseInt(x.trim(), 10));
      if (!isNaN(s) && !isNaN(e) && s >= 1 && e <= maxPages && s <= e) parsed.push({ start: s, end: e });
    } else {
      const p = parseInt(part, 10);
      if (!isNaN(p) && p >= 1 && p <= maxPages) parsed.push({ start: p, end: p });
    }
  }
  return parsed;
}

async function blobOf(res: { outputBlob?: Blob; outputUrl?: string }): Promise<Blob> {
  if (res.outputBlob) return res.outputBlob;
  if (res.outputUrl) return (await fetch(res.outputUrl)).blob();
  throw new Error("No output was produced.");
}

export function PDFSplitterEngine() {
  const [mode, setMode] = useState<Mode>("range");
  const [rangeStart, setRangeStart] = useState("1");
  const [rangeEnd, setRangeEnd] = useState("1");
  const [custom, setCustom] = useState("1-3, 5");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const file = files[0];
    const base = file.name.replace(/\.pdf$/i, "");
    const total = await countPages(file);
    progress("Splitting…");
    if (mode === "all") {
      const res = await extractAllPages(file);
      if (res.status !== "success") throw new Error(res.error || "Couldn't extract the pages.");
      return [{ name: `${base}-pages.zip`, blob: await blobOf(res) }];
    }
    let ranges: SplitRange[];
    if (mode === "custom") {
      ranges = parseCustomRanges(custom, total);
      if (!ranges.length) throw new Error(`Enter page ranges between 1 and ${total}, like 1-3, 5.`);
    } else {
      const start = parseInt(rangeStart, 10);
      const end = parseInt(rangeEnd, 10);
      if (isNaN(start) || isNaN(end) || start < 1 || end > total || start > end) throw new Error(`Pages must be between 1 and ${total}.`);
      ranges = [{ start, end }];
    }
    const res = await splitPDF(file, ranges, true);
    if (res.status !== "success") throw new Error(res.error || "Couldn't split this PDF.");
    const isZip = Boolean(res.metadata?.isZip);
    return [{ name: isZip ? `${base}-split.zip` : `${base}-split.pdf`, blob: await blobOf(res) }];
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      describe={async (f) => {
        const n = await countPages(f);
        return `${n} ${n === 1 ? "page" : "pages"}`;
      }}
      actionLabel={() => "Split PDF"}
      run={run}
      settings={
        <>
          <div role="radiogroup" aria-label="Split method" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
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
          {mode === "range" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="startPage" className="text-[13px]">From page</Label>
                <Input id="startPage" type="number" min={1} value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="endPage" className="text-[13px]">To page</Label>
                <Input id="endPage" type="number" min={1} value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} />
              </div>
            </div>
          )}
          {mode === "custom" && (
            <div className="space-y-1">
              <Label htmlFor="customRanges" className="text-[13px]">Pages or ranges, separated by commas</Label>
              <Input id="customRanges" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="1-3, 5, 7" />
            </div>
          )}
          {mode === "all" && <p className="text-[13px] text-muted-foreground">Every page becomes its own PDF, packed in one ZIP.</p>}
        </>
      }
    />
  );
}
