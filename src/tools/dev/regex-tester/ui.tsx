"use client";

import { ModeSwitch } from "@/components/tools/mode-switch";
import { AIRegexBuilderEngine } from "./ai-ui";
import { RegexTesterEngine } from "./test-ui";

/** Regex Tester with "Write with AI": describe a pattern in words, then test it here. */
export function RegexToolEngine({ preset }: { preset?: string }) {
  return (
    <ModeSwitch
      label="Regex mode"
      preset={preset}
      modes={[
        { id: "test", label: "Test", render: () => <RegexTesterEngine /> },
        { id: "ai", label: "Write with AI", render: () => <AIRegexBuilderEngine /> },
      ]}
    />
  );
}
