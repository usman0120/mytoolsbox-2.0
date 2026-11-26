"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { TextToPDFEngine } from "./pdf-ui";
import { TxtToDocxEngine } from "./word-ui";

/** Text to PDF or Word: one converter, two output formats. */
export function TextToDocumentEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="Output format"
      preset={preset}
      modes={[
        { id: "pdf", label: "PDF", render: () => <TextToPDFEngine /> },
        { id: "word", label: "Word (.docx)", render: () => <TxtToDocxEngine /> },
      ]}
    />
  );
}
