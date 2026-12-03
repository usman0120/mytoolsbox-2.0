"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TextTool } from "@/components/templates/text-tool";
import { cleanText, type CleanTextOptions } from "@/tools/work/text-cleaner/engine";

type Preset = "tidy" | "html" | "dedup" | "plain" | "custom";

const MODES: { id: Preset; label: string }[] = [
  { id: "tidy", label: "Tidy spaces" },
  { id: "html", label: "Strip HTML" },
  { id: "dedup", label: "Remove duplicates" },
  { id: "plain", label: "Plain ASCII" },
  { id: "custom", label: "Custom" },
];

const BASE: CleanTextOptions = {
  removeExtraSpaces: false,
  removeLineBreaks: false,
  removeHTML: false,
  trimLines: false,
  removeEmptyLines: false,
  removeDuplicateLines: false,
  stripEmojis: false,
  stripNonAscii: false,
  sortLines: "none",
  numberLines: false,
  removePunctuation: false,
  findText: "",
  replaceText: "",
  useRegex: false,
};

const PRESETS: Record<Exclude<Preset, "custom">, CleanTextOptions> = {
  tidy: { ...BASE, removeExtraSpaces: true, trimLines: true, removeEmptyLines: true },
  html: { ...BASE, removeHTML: true, removeExtraSpaces: true, trimLines: true, removeEmptyLines: true },
  dedup: { ...BASE, removeDuplicateLines: true, removeEmptyLines: true, trimLines: true, sortLines: "asc" },
  plain: { ...BASE, removeHTML: true, stripEmojis: true, stripNonAscii: true, removeExtraSpaces: true },
};

const TOGGLES: { key: keyof CleanTextOptions; label: string }[] = [
  { key: "removeExtraSpaces", label: "Extra spaces" },
  { key: "trimLines", label: "Trim lines" },
  { key: "removeEmptyLines", label: "Empty lines" },
  { key: "removeDuplicateLines", label: "Duplicate lines" },
  { key: "removeHTML", label: "HTML tags" },
  { key: "removeLineBreaks", label: "Line breaks" },
  { key: "stripEmojis", label: "Emojis" },
  { key: "stripNonAscii", label: "Non-ASCII" },
  { key: "removePunctuation", label: "Punctuation" },
  { key: "numberLines", label: "Number lines" },
];

/** Clean up pasted text live: presets or custom rules. */
export function TextCleanerEngine() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Preset>("tidy");
  const [custom, setCustom] = useState<CleanTextOptions>(PRESETS.tidy);
  const text = useDeferredValue(input);

  const opts = mode === "custom" ? custom : PRESETS[mode];

  const res = useMemo(() => {
    if (!text) return { output: "", error: null as string | null };
    try {
      return { output: cleanText(text, opts), error: null };
    } catch {
      return { output: "", error: "The find pattern isn't a valid regular expression." };
    }
  }, [text, opts]);

  const update = (patch: Partial<CleanTextOptions>) => setCustom({ ...custom, ...patch });

  return (
    <TextTool
      modes={MODES}
      mode={mode}
      onMode={(m) => {
        if (m === "custom" && mode !== "custom") setCustom(PRESETS[mode as Exclude<Preset, "custom">]);
        setMode(m as Preset);
      }}
      options={
        mode === "custom" ? (
          <>
            {TOGGLES.map((t) => (
              <label key={t.key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(custom[t.key])}
                  onChange={(e) => update({ [t.key]: e.target.checked })}
                  className="size-4 accent-[var(--space-strong)]"
                />
                {t.label}
              </label>
            ))}
            <label className="flex items-center gap-2">
              Sort
              <select
                value={custom.sortLines ?? "none"}
                onChange={(e) => update({ sortLines: e.target.value as "none" | "asc" | "desc" })}
                className="h-8 rounded-md border bg-background px-2 text-sm"
              >
                <option value="none">Keep order</option>
                <option value="asc">A to Z</option>
                <option value="desc">Z to A</option>
              </select>
            </label>
            <Input value={custom.findText ?? ""} onChange={(e) => update({ findText: e.target.value })} className="h-8 w-40 text-[13px]" aria-label="Find" placeholder="Find" />
            <Input value={custom.replaceText ?? ""} onChange={(e) => update({ replaceText: e.target.value })} className="h-8 w-40 text-[13px]" aria-label="Replace with" placeholder="Replace with" />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={Boolean(custom.useRegex)} onChange={(e) => update({ useRegex: e.target.checked })} className="size-4 accent-[var(--space-strong)]" />
              Regex
            </label>
          </>
        ) : undefined
      }
      input={input}
      onInput={setInput}
      inputLabel="Text"
      placeholder="Paste the text you want to clean."
      accept=".txt,.md,.csv,text/plain"
      inputActions={
        <Button size="sm" variant="ghost" onClick={() => setInput("")} disabled={!input} title={input ? undefined : "Nothing to clear"}>
          Clear
        </Button>
      }
      output={res.output}
      outputLabel="Cleaned text"
      status={res.output ? `${res.output.length} characters` : null}
      error={res.error}
      download={{ name: "cleaned.txt", mime: "text/plain" }}
    />
  );
}
