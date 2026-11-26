"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TextTool } from "@/components/templates/text-tool";
import { formatJSON, jsonToCSV, jsonToYAML, minifyJSON, queryJSON, repairJSON, type JSONProcessResult } from "./engine";

const SAMPLE_JSON = `{
  "project": "Field notes",
  "version": "2.4.0",
  "active": true,
  "stats": { "entries": 1250, "rating": 4.9 },
  "tags": ["research", "notes", "2026"]
}`;

type Mode = "format" | "minify" | "yaml" | "csv" | "query";

const MODES: { id: Mode; label: string }[] = [
  { id: "format", label: "Format" },
  { id: "minify", label: "Minify" },
  { id: "yaml", label: "To YAML" },
  { id: "csv", label: "To CSV" },
  { id: "query", label: "Query" },
];

const OUT: Record<Mode, { label: string; ext: string; mime: string }> = {
  format: { label: "Formatted JSON", ext: "json", mime: "application/json" },
  minify: { label: "Minified JSON", ext: "json", mime: "application/json" },
  yaml: { label: "YAML", ext: "yaml", mime: "text/yaml" },
  csv: { label: "CSV", ext: "csv", mime: "text/csv" },
  query: { label: "Query result", ext: "txt", mime: "text/plain" },
};

/** Format, validate, minify and convert JSON live as you type. The /validate variant opens the same view. */
export function JSONFormatterEngine() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [mode, setMode] = useState<Mode>("format");
  const [indent, setIndent] = useState<2 | 4 | "\t">(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [queryPath, setQueryPath] = useState("$.stats.entries");
  const text = useDeferredValue(input);

  const res: JSONProcessResult = useMemo(() => {
    if (!text.trim()) return { success: false, output: "", error: "" };
    switch (mode) {
      case "minify":
        return minifyJSON(text);
      case "yaml":
        return jsonToYAML(text);
      case "csv":
        return jsonToCSV(text);
      case "query":
        return queryJSON(text, queryPath);
      default:
        return formatJSON(text, { indent, sortKeys });
    }
  }, [text, mode, indent, sortKeys, queryPath]);

  const repaired = useMemo(() => (res.success || !text.trim() ? null : repairJSON(text)), [res.success, text]);
  const where = res.errorLocation ? ` (line ${res.errorLocation.line}, column ${res.errorLocation.column})` : "";
  const out = OUT[mode];

  return (
    <TextTool
      mono
      modes={MODES}
      mode={mode}
      onMode={(m) => setMode(m as Mode)}
      options={
        <>
          {mode === "format" && (
            <>
              <label className="flex items-center gap-2">
                Indent
                <select value={String(indent)} onChange={(e) => setIndent(e.target.value === "\t" ? "\t" : (Number(e.target.value) as 2 | 4))} className="h-8 rounded-md border bg-background px-2 text-sm">
                  <option value="2">2 spaces</option>
                  <option value="4">4 spaces</option>
                  <option value={"\t"}>Tabs</option>
                </select>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} className="size-4 accent-[var(--space-strong)]" />
                Sort keys
              </label>
            </>
          )}
          {mode === "query" && (
            <label className="flex items-center gap-2">
              Path
              <Input value={queryPath} onChange={(e) => setQueryPath(e.target.value)} className="h-8 w-56 font-mono text-[13px]" aria-label="JSON path" placeholder="$.items[0].name" />
            </label>
          )}
        </>
      }
      input={input}
      onInput={setInput}
      inputLabel="JSON"
      placeholder="Paste JSON here, or open a .json file."
      accept=".json,application/json,text/plain"
      inputActions={
        <>
          <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE_JSON)}>
            Sample
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setInput("")} disabled={!input}>
            Clear
          </Button>
        </>
      }
      output={res.success ? res.output : ""}
      outputLabel={out.label}
      status={
        res.success && res.stats ? (
          <span>
            <span className="font-medium text-success">Valid JSON</span> · {res.stats.keyCount} keys · depth {res.stats.depth}
          </span>
        ) : null
      }
      error={
        res.success || !text.trim() ? null : (
          <>
            <p>
              {res.error ?? "This isn't valid JSON."}
              {where}
            </p>
            {repaired?.success && (
              <Button size="sm" variant="outline" className="gap-1.5 text-foreground" onClick={() => setInput(repaired.output)}>
                <Wrench className="size-4" /> Repair JSON
              </Button>
            )}
          </>
        )
      }
      download={{ name: `data.${out.ext}`, mime: out.mime }}
    />
  );
}
