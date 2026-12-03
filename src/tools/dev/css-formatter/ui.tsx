"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextTool } from "@/components/templates/text-tool";
import { formatCSS, minifyCSS } from "@/tools/dev/css-formatter/engine";

const SAMPLE_CSS = `/* Card Component Styles */
.card-container{padding:24px;border-radius:12px;background-color:#ffffff;box-shadow:0 10px 15px -3px rgba(0,0,0,0.1);display:flex;flex-direction:column;max-width:400px;margin:0 auto;}
.card-title{font-size:1.5rem;font-weight:700;color:#1e293b;margin-bottom:8px;}
.card-body{color:#64748b;line-height:1.6;font-size:0.875rem;}
@media (max-width: 640px){
.card-container{padding:16px;margin:8px;}
.card-title{font-size:1.25rem;}
}`;

type Mode = "format" | "minify";
const MODES = [
  { id: "format", label: "Format" },
  { id: "minify", label: "Minify" },
];

/** Format or minify CSS live as you type. */
export function CSSFormatterEngine() {
  const [input, setInput] = useState(SAMPLE_CSS);
  const [mode, setMode] = useState<Mode>("format");
  const [indent, setIndent] = useState<"2" | "4" | "tab">("2");
  const [sortProperties, setSortProperties] = useState(false);
  const [preserveComments, setPreserveComments] = useState(true);
  const text = useDeferredValue(input);

  const result = useMemo(() => {
    if (!text.trim()) return null;
    if (mode === "minify") return minifyCSS(text);
    return formatCSS(text, {
      indentSize: indent === "tab" ? 2 : Number(indent),
      useTabs: indent === "tab",
      sortProperties,
      preserveComments,
    });
  }, [text, mode, indent, sortProperties, preserveComments]);

  const data = result?.data;
  const failed = result && result.status === "error" && !data;

  return (
    <TextTool
      mono
      modes={MODES}
      mode={mode}
      onMode={(m) => setMode(m as Mode)}
      options={
        mode === "format" ? (
          <>
            <label className="flex items-center gap-2">
              Indent
              <select value={indent} onChange={(e) => setIndent(e.target.value as "2" | "4" | "tab")} className="h-8 rounded-md border bg-background px-2 text-sm">
                <option value="2">2 spaces</option>
                <option value="4">4 spaces</option>
                <option value="tab">Tabs</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={sortProperties} onChange={(e) => setSortProperties(e.target.checked)} className="size-4 accent-[var(--space-strong)]" />
              Sort declarations
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={preserveComments} onChange={(e) => setPreserveComments(e.target.checked)} className="size-4 accent-[var(--space-strong)]" />
              Keep comments
            </label>
          </>
        ) : undefined
      }
      input={input}
      onInput={setInput}
      inputLabel="CSS"
      placeholder="Paste CSS here, or open a .css file."
      accept=".css,text/css,text/plain"
      inputActions={
        <>
          <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE_CSS)}>
            Sample
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setInput("")} disabled={!input}>
            Clear
          </Button>
        </>
      }
      output={data?.output ?? ""}
      outputLabel={mode === "format" ? "Formatted CSS" : "Minified CSS"}
      status={data ? `${data.ruleCount} rules · ${data.originalBytes.toLocaleString()} to ${data.resultBytes.toLocaleString()} bytes (${data.diffPct})` : null}
      error={failed ? (result?.error ?? "This CSS couldn't be processed.") : null}
      download={{ name: mode === "format" ? "styles.css" : "styles.min.css", mime: "text/css" }}
    />
  );
}
