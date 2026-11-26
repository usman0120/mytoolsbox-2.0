"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { PdfEditorEngine } from "./editor-ui";
import { PDFHighlighterNotesEngine } from "./notes-ui";

/** Edit PDF: edit the pages themselves, or collect highlighted study notes from the PDF's text. */
export function EditPdfEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="Edit PDF mode"
      preset={preset}
      modes={[
        { id: "edit", label: "Edit pages", render: () => <PdfEditorEngine /> },
        { id: "notes", label: "Study notes", render: () => <PDFHighlighterNotesEngine /> },
      ]}
    />
  );
}
