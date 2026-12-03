"use client";

import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { extractPdfPlainText } from "./text-ui";

const textToMarkdown = (text: string): string => {
  const lines = text.split("\n");
  const mdLines: string[] = [];
  let prevEmpty = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (!prevEmpty) mdLines.push("");
      prevEmpty = true;
      continue;
    }
    prevEmpty = false;

    // Detect headings (all caps, short lines)
    if (trimmed === trimmed.toUpperCase() && trimmed.length < 80 && /^[A-Z0-9\s\-:]+$/.test(trimmed)) {
      mdLines.push(`## ${trimmed.charAt(0) + trimmed.slice(1).toLowerCase()}`);
      continue;
    }
    // Detect numbered lists
    if (/^\d+[.)]\s/.test(trimmed)) {
      mdLines.push(trimmed);
      continue;
    }
    // Detect bullet points
    if (/^[•\-*]\s/.test(trimmed)) {
      mdLines.push(`- ${trimmed.replace(/^[•\-*]\s*/, "")}`);
      continue;
    }
    mdLines.push(trimmed);
  }
  return mdLines.join("\n");
};

export function PDFToMarkdownEngine() {
  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Reading text…");
      const text = textToMarkdown(await extractPdfPlainText(file));
      out.push({ name: `${file.name.replace(/\.pdf$/i, "")}.md`, blob: new Blob([text], { type: "text/markdown;charset=utf-8" }) });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      multiple
      maxBytes={50 * 1024 * 1024}
      actionLabel={(n) => (n === 1 ? "Convert to Markdown" : `Convert ${n} PDFs`)}
      run={run}
    />
  );
}
