"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { AIAPIDocumentationGeneratorEngine } from "./api-ui";
import { AIDocumentationGeneratorEngine } from "./code-ui";

/** Docs Generator: code comments (JSDoc, docstrings…) or API reference docs from route handlers. */
export function DocsGeneratorEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="What to document"
      preset={preset}
      modes={[
        { id: "code", label: "Code comments", render: () => <AIDocumentationGeneratorEngine /> },
        { id: "api", label: "API docs", render: () => <AIAPIDocumentationGeneratorEngine /> },
      ]}
    />
  );
}
