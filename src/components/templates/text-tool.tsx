"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { AlertCircle, Check, Copy, Download, FileUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface TextMode {
  id: string;
  label: string;
}

export interface TextToolProps {
  modes?: TextMode[];
  mode?: string;
  onMode?: (id: string) => void;
  /** Options for the current mode, shown beside the mode switch. */
  options?: ReactNode;
  input: string;
  onInput: (value: string) => void;
  inputLabel?: string;
  placeholder?: string;
  /** Files the input accepts via "Open file" or a drop anywhere on the page, e.g. ".json,application/json". */
  accept?: string;
  /** Extra buttons in the input header (Sample, Clear…). */
  inputActions?: ReactNode;
  output: string;
  outputLabel?: string;
  /** Shown in place of the output when the input can't be processed. */
  error?: ReactNode;
  /** A short status in the output header, e.g. "Valid · 12 keys". */
  status?: ReactNode;
  download?: { name: string; mime: string };
  /** Use a monospace editor (code, data). */
  mono?: boolean;
}

/** Segmented control: compact, left-aligned (finalization section 6, text and dev tools). */
function Segmented({ modes, mode, onMode }: { modes: TextMode[]; mode: string; onMode: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Mode" className="inline-flex max-w-full overflow-x-auto rounded-lg border bg-muted/50 p-0.5 [scrollbar-width:none]">
      {modes.map((m) => (
        <button
          key={m.id}
          type="button"
          role="radio"
          aria-checked={m.id === mode}
          onClick={() => onMode(m.id)}
          className={cn(
            "h-8 rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
            m.id === mode ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Text template: input left, live output right; Copy and Download live in the output header.
 * The output is computed by the tool on every change, so there's no Process button.
 */
export function TextTool(p: TextToolProps) {
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const outputId = useId();
  const ready = !p.error && p.output.length > 0;
  const editor = cn(
    "block min-h-[32vh] w-full flex-1 resize-y rounded-b-xl border-0 bg-transparent p-4 text-sm leading-6 outline-none lg:min-h-[60vh]",
    p.mono && "font-mono text-[13px]",
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(p.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy. Select the output and copy it manually.");
    }
  };

  const download = () => {
    if (!p.download) return;
    const url = URL.createObjectURL(new Blob([p.output], { type: p.download.mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = p.download.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="space-y-3">
      {(p.modes || p.options) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {p.modes && p.mode && p.onMode && <Segmented modes={p.modes} mode={p.mode} onMode={p.onMode} />}
          {p.options && <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">{p.options}</div>}
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="flex min-w-0 flex-col rounded-xl border bg-card">
          <header className="flex min-h-11 min-w-0 items-center gap-2 border-b px-3">
            <label htmlFor={inputId} className="text-sm font-medium">
              {p.inputLabel ?? "Input"}
            </label>
            <div className="ml-auto flex items-center gap-1">
              {p.inputActions}
              {p.accept && (
                <>
                  <input
                    ref={fileInput}
                    type="file"
                    accept={p.accept}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) p.onInput(await f.text());
                    }}
                  />
                  <Button size="sm" variant="ghost" className="gap-1.5" onClick={() => fileInput.current?.click()} aria-label="Open file">
                    <FileUp className="size-4" /> <span className="hidden sm:inline">Open file</span>
                  </Button>
                </>
              )}
            </div>
          </header>
          <textarea
            id={inputId}
            value={p.input}
            onChange={(e) => p.onInput(e.target.value)}
            placeholder={p.placeholder}
            spellCheck={!p.mono}
            className={editor}
          />
        </section>

        <section className="flex min-w-0 flex-col rounded-xl border bg-card" aria-live="polite">
          <header className="flex min-h-11 items-center gap-2 border-b px-3">
            <label htmlFor={outputId} className="text-sm font-medium">
              {p.outputLabel ?? "Result"}
            </label>
            {p.status && !p.error && <span className="min-w-0 truncate text-[13px] text-muted-foreground">{p.status}</span>}
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <Button size="sm" variant="ghost" className="gap-1.5" onClick={copy} disabled={!ready} aria-label={copied ? "Copied" : "Copy result"}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
              </Button>
              {p.download && (
                <Button size="sm" variant="ghost" className="gap-1.5" onClick={download} disabled={!ready} aria-label="Download result">
                  <Download className="size-4" /> <span className="hidden sm:inline">Download</span>
                </Button>
              )}
            </div>
          </header>
          {p.error ? (
            <div className="flex min-h-[32vh] flex-1 gap-2 p-4 text-sm text-destructive lg:min-h-[60vh]" role="alert">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div className="min-w-0 space-y-3 whitespace-pre-wrap">{p.error}</div>
            </div>
          ) : (
            <textarea id={outputId} value={p.output} readOnly className={editor} placeholder="The result appears here as you type." />
          )}
        </section>
      </div>
    </div>
  );
}
