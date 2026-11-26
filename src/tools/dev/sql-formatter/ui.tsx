"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { AISQLAssistantEngine } from "./ai-ui";
import { SQLFormatterEngine } from "./format-ui";

/** SQL Formatter with "Explain or write with AI" for queries you want explained or drafted. */
export function SqlToolEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="SQL mode"
      preset={preset}
      modes={[
        { id: "format", label: "Format", render: () => <SQLFormatterEngine /> },
        { id: "ai", label: "Explain or write with AI", render: () => <AISQLAssistantEngine /> },
      ]}
    />
  );
}
