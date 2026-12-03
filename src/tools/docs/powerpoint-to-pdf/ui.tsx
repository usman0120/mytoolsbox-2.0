"use client";

import { useState } from "react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { cn } from "@/lib/utils";
import { pptToPDF } from "@/tools/docs/powerpoint-to-pdf/engine";

type Theme = "clean-light" | "modern-navy" | "dark-slate";

const THEMES: { id: Theme; label: string; desc: string }[] = [
  { id: "clean-light", label: "Light", desc: "Blue banner on a light background" },
  { id: "modern-navy", label: "Navy", desc: "Deep navy with cyan accents" },
  { id: "dark-slate", label: "Dark slate", desc: "Charcoal with warm amber accents" },
];

export function PPTToPDFEngine() {
  const [theme, setTheme] = useState<Theme>("clean-light");

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const out: FileResult[] = [];
    for (const [i, file] of files.entries()) {
      progress(files.length > 1 ? `File ${i + 1} of ${files.length}…` : "Converting…");
      const res = await pptToPDF(file, { theme });
      if (res.status !== "success" || !res.outputBlob) throw new Error(res.error || `Couldn't convert ${file.name}.`);
      out.push({ name: `${file.name.replace(/\.[^.]+$/, "")}.pdf`, blob: res.outputBlob });
    }
    return out;
  };

  return (
    <FileTool
      noun={{ one: "PowerPoint file", many: "PowerPoint files" }}
      accept=".pptx,.ppt"
      multiple
      actionLabel={(n) => (n === 1 ? "Convert to PDF" : `Convert ${n} files to PDF`)}
      run={run}
      settings={
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Slide theme</legend>
          <div role="radiogroup" className="space-y-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={theme === t.id}
                onClick={() => setTheme(t.id)}
                className={cn("w-full rounded-lg border p-3 text-left transition-colors", theme === t.id ? "border-[var(--space)] bg-[color-mix(in_srgb,var(--space)_8%,transparent)]" : "hover:border-foreground/30")}
              >
                <span className="block text-sm font-medium">{t.label}</span>
                <span className="block text-[13px] text-muted-foreground">{t.desc}</span>
              </button>
            ))}
          </div>
        </fieldset>
      }
    />
  );
}
