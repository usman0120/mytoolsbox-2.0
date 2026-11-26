"use client";

import { useState } from "react";
import { Camera, Check, ChevronDown, Copy, Download, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AiTool } from "@/components/templates/ai-tool";
import { AiMarkdown } from "@/components/ai/ai-markdown";
import { solveMath as aiSolveMath } from "@/lib/ai/services/math-solver";
import { solveMath, type GraphData } from "@/lib/math/engine";
import { MathGraph } from "@/features/apps/math-graph";
import { MathImageUpload } from "@/features/apps/math-image-upload";

/** Wraps a bare LaTeX answer (no $ delimiters) so KaTeX renders it. */
const asMath = (text: string) => (text.includes("$") || !/[\\^_{}]/.test(text) ? text : `$${text}$`);

interface Solution {
  id: string;
  input: string;
  result: string;
  steps: string[];
  topic: string;
  graphData?: GraphData;
  practiceQuestions: { question: string; answer: string; difficulty: "easy" | "medium" | "hard" }[];
  isAI: boolean;
  verified?: "match" | "mismatch" | "unchecked";
}

const EXAMPLES = ["Solve 2x² + 5x − 3 = 0", "Derivative of x³·sin(x)", "Integrate 3x² + 2x", "Solve sin(2θ) = cos(θ)", "What is 15% of 200?"];

function local(input: string): Solution {
  const r = solveMath(input);
  return {
    id: `${Date.now()}`,
    input,
    result: r.result,
    steps: r.steps,
    topic: r.topic,
    graphData: r.graphData,
    practiceQuestions: r.practiceQuestions,
    isAI: false,
  };
}

function SolutionCard({ s, onTry }: { s: Solution; onTry: (q: string) => void }) {
  const [copied, setCopied] = useState(false);
  const text = `Problem: ${s.input}\n\nAnswer: ${s.result}\n\nSteps:\n${s.steps.map((x, i) => `${i + 1}. ${x}`).join("\n")}`;
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "math-solution.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <article className="rounded-xl border bg-card">
      <header className="flex items-start gap-3 border-b p-4">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-sm break-words">{s.input}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
            {s.topic}
            {s.isAI && (
              <span className="inline-flex items-center gap-1">
                · <Sparkles className="size-3" /> AI
              </span>
            )}
            {s.verified === "match" && (
              <span className="inline-flex items-center gap-1 font-medium text-success" title="The answer was substituted back on your device and checks out.">
                · <Check className="size-3.5" /> Checked on your device
              </span>
            )}
            {s.verified === "mismatch" && <span className="font-medium text-destructive">· The answer didn&apos;t check out; review the steps</span>}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Copy solution"
            onClick={() =>
              navigator.clipboard.writeText(text).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              })
            }
          >
            {copied ? <Check /> : <Copy />}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Download solution" onClick={download}>
            <Download />
          </Button>
        </div>
      </header>

      <div className="space-y-4 p-4">
        <div>
          <p className="text-[13px] text-muted-foreground">Answer</p>
          <div className="mt-1 text-xl font-semibold">
            <AiMarkdown text={asMath(s.result)} />
          </div>
        </div>

        {s.steps.length > 0 && (
          <details open className="group">
            <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-semibold">
              <ChevronDown className="size-4 transition-transform group-open:rotate-0 -rotate-90" /> Steps ({s.steps.length})
            </summary>
            <ol className="mt-3 space-y-3">
              {s.steps.map((step, i) => (
                <li key={i} className="flex gap-3 text-sm leading-6">
                  <span className="tabular flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <AiMarkdown text={asMath(step)} />
                  </div>
                </li>
              ))}
            </ol>
          </details>
        )}

        {s.graphData && (
          <div className="overflow-hidden rounded-lg border">
            <MathGraph data={s.graphData} />
          </div>
        )}

        {s.practiceQuestions.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold">Try a similar one</p>
            <div className="flex flex-wrap gap-2">
              {s.practiceQuestions.slice(0, 3).map((q) => (
                <button key={q.question} type="button" onClick={() => onTry(q.question)} className="rounded-full border px-3 py-1.5 text-sm hover:border-foreground/30 hover:bg-muted">
                  {q.question}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

/** Math Solver: step-by-step answers from AI, checked on the device where possible, with an offline fallback. */
export function MathSolverEngine() {
  const [input, setInput] = useState("");
  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(false);

  const solve = async () => {
    const problem = input.trim();
    if (!problem) return;
    setBusy(true);
    try {
      const ai = await aiSolveMath({ problem });
      setSolutions((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          input: problem,
          result: ai.solution,
          steps: ai.steps.length ? ai.steps : [ai.explanation],
          topic: ai.topic || "Solution",
          verified: ai.verified,
          practiceQuestions: [],
          isAI: true,
        },
      ]);
    } catch {
      // AI unavailable or over the limit: solve on the device instead.
      setSolutions((prev) => [...prev, local(problem)]);
      toast.info("Solved on your device without AI.");
    } finally {
      setBusy(false);
      setInput("");
    }
  };

  return (
    <AiTool
      examples={EXAMPLES}
      input={input}
      onInput={setInput}
      onSubmit={solve}
      busy={busy}
      busyLabel="Solving"
      placeholder="Type a problem, e.g. solve x² − 4 = 0"
      intro={photo ? <MathImageUpload onTextExtracted={(t) => (setInput(t), setPhoto(false))} isProcessing={busy} /> : null}
      extras={
        <Button type="button" size="sm" variant="ghost" className="gap-1.5" aria-pressed={photo} onClick={() => setPhoto((v) => !v)}>
          <Camera className="size-4" /> Photo
        </Button>
      }
    >
      {solutions.length
        ? solutions.map((s) => (
            <SolutionCard key={s.id} s={s} onTry={(q) => setInput(q)} />
          ))
        : null}
    </AiTool>
  );
}
