"use client";

import { useState, type ReactNode } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Answer card for AI-template tools: a header with copy and download, then the content. */
export function AnswerCard({
  title,
  meta,
  copyText,
  filename,
  children,
  actions,
  className,
}: {
  title: ReactNode;
  meta?: ReactNode;
  copyText: string;
  filename: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const download = () => {
    const url = URL.createObjectURL(new Blob([copyText], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <article className={cn("rounded-xl border bg-card", className)}>
      <header className="flex items-start gap-3 border-b p-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold break-words">{title}</p>
          {meta && <p className="mt-1 text-[13px] text-muted-foreground">{meta}</p>}
        </div>
        <div className="flex shrink-0 gap-1">
          {actions}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Copy"
            onClick={() =>
              navigator.clipboard.writeText(copyText).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              })
            }
          >
            {copied ? <Check /> : <Copy />}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Download" onClick={download}>
            <Download />
          </Button>
        </div>
      </header>
      <div className="p-4">{children}</div>
    </article>
  );
}

/** Small single-choice control for tool options (tone, length, style). */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-8 rounded-md border bg-background px-2 text-[13px] text-foreground"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
