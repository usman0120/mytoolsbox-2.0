"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { PDFToMarkdownEngine } from "./markdown-ui";
import { PDFToTextEngine } from "./text-ui";

/** PDF to Text: plain text, or Markdown with headings and lists detected. */
export function PdfToTextToolEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="Output format"
      preset={preset}
      modes={[
        { id: "text", label: "Plain text", render: () => <PDFToTextEngine /> },
        { id: "markdown", label: "Markdown", render: () => <PDFToMarkdownEngine /> },
      ]}
    />
  );
}
