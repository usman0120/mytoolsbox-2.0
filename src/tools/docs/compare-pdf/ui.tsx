"use client";

import { FileTool, type FileResult } from "@/components/templates/file-tool";

async function extractText(file: File): Promise<string> {
  try {
    const { getDocument } = await import("pdfjs-dist");
    const pdf = await getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      pages.push(textContent.items.map((item: { str?: string }) => item.str ?? "").join(" "));
    }
    return pages.join("\n");
  } catch {
    const text = await file.text();
    return text.replace(/[^\x20-\x7E\x0A\x0D\x09]/g, " ").replace(/\s+/g, " ").trim();
  }
}

const clip = (s: string, n: number) => `${s.slice(0, n)}${s.length > n ? "..." : ""}`;

export function PDFCompareEngine() {
  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    if (files.length !== 2) throw new Error("Pick exactly 2 PDFs: the original first, then the changed one.");
    progress("Reading both PDFs…");
    const [a, b] = await Promise.all(files.map(extractText));
    const lines1 = a.split("\n");
    const lines2 = b.split("\n");
    const diffs: string[] = [];
    for (let i = 0; i < Math.max(lines1.length, lines2.length); i++) {
      const l1 = (lines1[i] || "").trim();
      const l2 = (lines2[i] || "").trim();
      if (l1 === l2) continue;
      if (!l1) diffs.push(`Line ${i + 1}: Added → "${clip(l2, 100)}"`);
      else if (!l2) diffs.push(`Line ${i + 1}: Removed → "${clip(l1, 100)}"`);
      else diffs.push(`Line ${i + 1}: Changed from "${clip(l1, 60)}" to "${clip(l2, 60)}"`);
    }
    const body = diffs.length ? `${diffs.length} difference(s) found\n\n${diffs.join("\n")}\n` : "The documents are identical.\n";
    const report = `Original: ${files[0].name}\nChanged: ${files[1].name}\n\n${body}`;
    return [{ name: "pdf-comparison.txt", blob: new Blob([report], { type: "text/plain" }) }];
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      actionLabel={(n) => (n === 2 ? "Compare PDFs" : `Compare PDFs (need 2, have ${n})`)}
      run={run}
      settings={<p className="text-[13px] text-muted-foreground">Add the original first, then the changed version. Use the arrows to reorder.</p>}
    />
  );
}
