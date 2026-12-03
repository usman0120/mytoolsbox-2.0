"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { csvToExcel, detectDelimiter, parseCsvText } from "@/tools/docs/csv-to-excel/engine";

export function CSVToExcelEngine() {
  const [sheetName, setSheetName] = useState("Sheet1");
  const [delimiter, setDelimiter] = useState("auto");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Converting…");
      const effective = delimiter === "auto" ? detectDelimiter((await file.text()).slice(0, 4000)) : delimiter;
      const res = await csvToExcel(file, { sheetName: sheetName.trim() || "Sheet1", delimiter: effective });
      if (res.status !== "success" || !res.outputBlob) throw new Error(res.error || `Couldn't convert ${file.name}.`);
      out.push({ name: `${file.name.replace(/\.[^.]+$/, "")}.xlsx`, blob: res.outputBlob });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "CSV file", many: "CSV files" }}
      accept=".csv,.tsv,.txt,text/csv"
      multiple
      describe={async (f) => {
        const text = await f.text();
        const rows = parseCsvText(text, detectDelimiter(text.slice(0, 4000)));
        return `${rows.length.toLocaleString()} rows`;
      }}
      actionLabel={(n) => (n === 1 ? "Convert to Excel" : `Convert ${n} files to Excel`)}
      run={run}
      settings={
        <>
          <div className="space-y-1.5">
            <Label htmlFor="csv-sheet" className="text-[13px]">Sheet name</Label>
            <Input id="csv-sheet" value={sheetName} onChange={(e) => setSheetName(e.target.value)} placeholder="Sheet1" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="csv-delim" className="text-[13px]">Separator</Label>
            <select id="csv-delim" value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className="h-9 w-full rounded-xl border border-border/50 bg-background px-2 text-sm">
              <option value="auto">Detect automatically</option>
              <option value=",">Comma (,)</option>
              <option value={"\t"}>Tab</option>
              <option value=";">Semicolon (;)</option>
              <option value="|">Pipe (|)</option>
            </select>
          </div>
        </>
      }
    />
  );
}
