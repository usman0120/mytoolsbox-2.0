"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextTool } from "@/components/templates/text-tool";
import { applyCaseConversion, type CaseType } from "@/tools/work/case-converter/engine";

const MODES: { id: CaseType; label: string }[] = [
  { id: "upper", label: "UPPERCASE" },
  { id: "lower", label: "lowercase" },
  { id: "title", label: "Title Case" },
  { id: "sentence", label: "Sentence case" },
  { id: "camel", label: "camelCase" },
  { id: "pascal", label: "PascalCase" },
  { id: "snake", label: "snake_case" },
  { id: "constant", label: "CONSTANT_CASE" },
  { id: "kebab", label: "kebab-case" },
  { id: "dot", label: "dot.case" },
  { id: "path", label: "path/case" },
  { id: "alternating", label: "aLtErNaTiNg" },
];

/** Convert text between 12 case styles live as you type. */
export function CaseConverterEngine() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<CaseType>("title");
  const text = useDeferredValue(input);
  const output = useMemo(() => applyCaseConversion(text, mode), [text, mode]);
  const words = output.trim() ? output.trim().split(/\s+/).length : 0;

  return (
    <TextTool
      modes={MODES}
      mode={mode}
      onMode={(m) => setMode(m as CaseType)}
      input={input}
      onInput={setInput}
      inputLabel="Text"
      placeholder="Type or paste your text here."
      accept=".txt,text/plain"
      inputActions={
        <Button size="sm" variant="ghost" onClick={() => setInput("")} disabled={!input} title={input ? undefined : "Nothing to clear"}>
          Clear
        </Button>
      }
      output={output}
      outputLabel="Converted text"
      status={output ? `${words} words · ${output.length} characters` : null}
      download={{ name: `text-${mode}.txt`, mime: "text/plain" }}
    />
  );
}
