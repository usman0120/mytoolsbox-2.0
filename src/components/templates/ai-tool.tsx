"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAiQuota } from "@/lib/ai/use-ai-quota";
import { cn } from "@/lib/utils";

export interface AiToolProps {
  /** Starter prompts shown until the first answer. */
  examples?: string[];
  input: string;
  onInput: (value: string) => void;
  onSubmit: () => void;
  busy?: boolean;
  /** Shown on the button while working, e.g. "Solving…". */
  busyLabel?: string;
  placeholder?: string;
  /** Answers, oldest first. */
  children?: ReactNode;
  /** Extra controls left of the send button (image upload, symbols…). */
  extras?: ReactNode;
  /** Shown above the input while empty, e.g. a short "what you can ask". */
  intro?: ReactNode;
}

/** Remaining free AI requests today, small and out of the way. */
function QuotaMeter() {
  const { remaining, limit } = useAiQuota();
  if (remaining === null || limit === null) return null;
  const low = remaining <= 3;
  return (
    <span className={cn("text-[13px] tabular", low ? "font-medium text-warning" : "text-muted-foreground")} title="Free AI requests left today on this device">
      {remaining} of {limit} left today
    </span>
  );
}

/**
 * AI template (finalization section 6): a single 760 px column like a chat. Example chips first,
 * answers in order, and the input pinned to the bottom of the screen with a quota meter.
 */
export function AiTool(p: AiToolProps) {
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const hasAnswers = Boolean(p.children) && (Array.isArray(p.children) ? p.children.length > 0 : true);

  // Bring a new answer into view.
  useEffect(() => {
    if (hasAnswers) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [hasAnswers, p.children]);

  // Grow the input with its content, up to a few lines.
  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [p.input]);

  return (
    <div className="mx-auto flex max-w-[760px] flex-col">
      {!hasAnswers && (
        <div className="space-y-4 pb-6">
          {p.intro}
          {p.examples && p.examples.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label="Examples">
              {p.examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    p.onInput(ex);
                    field.current?.focus();
                  }}
                  className="rounded-full border bg-card px-3 py-1.5 text-left text-sm transition-colors duration-150 hover:border-foreground/30 hover:bg-muted"
                >
                  {ex}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {hasAnswers && <div className="space-y-4 pb-6">{p.children}</div>}
      <div ref={end} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!p.busy && p.input.trim()) p.onSubmit();
        }}
        className="sticky bottom-[calc(var(--shell-bottom-nav-height)+0.5rem)] z-20 rounded-2xl border bg-card p-2 shadow-md lg:bottom-4"
      >
        <textarea
          ref={field}
          value={p.input}
          onChange={(e) => p.onInput(e.target.value)}
          onKeyDown={(e) => {
            // Don't send while an IME is composing (Japanese, Chinese, Korean input).
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (!p.busy && p.input.trim()) p.onSubmit();
            }
          }}
          rows={1}
          placeholder={p.placeholder}
          aria-label={p.placeholder ?? "Your question"}
          className="block max-h-[200px] min-h-11 w-full resize-none bg-transparent px-2 py-2.5 text-[15px] outline-none"
        />
        <div className="flex items-center gap-2 px-1 pt-1">
          {p.extras}
          <span className="ml-auto">
            <QuotaMeter />
          </span>
          <Button type="submit" size="icon" className="size-9 rounded-full" disabled={p.busy || !p.input.trim()} aria-label={p.busy ? p.busyLabel ?? "Working" : "Send"}>
            {p.busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
          </Button>
        </div>
      </form>
    </div>
  );
}
