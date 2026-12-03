"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AiTool } from "@/components/templates/ai-tool";
import { AnswerCard, Choice } from "@/components/templates/answer-card";

type SummaryFormat = "paragraph" | "bullets" | "tldr";

interface Result {
  id: string;
  format: SummaryFormat;
  source: number;
  summary: string;
}


const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

const STOP = new Set(["the", "and", "a", "an", "in", "on", "at", "to", "for", "of", "with", "is", "are", "was", "were", "it", "this", "that", "as", "by", "from"]);

/** Picks the highest-scoring sentences on the device (no upload). Returns null if the text is already short. */
function summarize(input: string, format: SummaryFormat, length: number): string | null {
  const sentences = input
    .replace(/([.!?])\s+/g, "$1|")
    .split("|")
    .map((s) => s.trim())
    .filter((s) => s.length > 12);
  if (sentences.length <= 2) return null;

  const freq: Record<string, number> = {};
  for (const w of input.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/)) {
    if (w.length > 2 && !STOP.has(w)) freq[w] = (freq[w] || 0) + 1;
  }
  const scored = sentences.map((sentence, idx) => {
    let score = 0;
    for (const w of sentence.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/)) if (freq[w]) score += freq[w];
    score += (1 - idx / sentences.length) * 2;
    return { sentence, score, idx };
  });
  scored.sort((a, b) => b.score - a.score);

  if (format === "tldr") return `TL;DR: ${scored[0].sentence}`;
  const min = format === "bullets" ? 3 : 2;
  const count = Math.max(min, Math.ceil(sentences.length * (length / 100)));
  const top = scored.slice(0, count).sort((a, b) => a.idx - b.idx);
  return format === "bullets" ? top.map((s) => `• ${s.sentence}`).join("\n\n") : top.map((s) => s.sentence).join(" ");
}

const FORMATS: { id: SummaryFormat; label: string }[] = [
  { id: "paragraph", label: "Paragraph" },
  { id: "bullets", label: "Bullet points" },
  { id: "tldr", label: "One line" },
];
const LENGTHS = [
  { id: "20", label: "Short" },
  { id: "40", label: "Balanced" },
  { id: "60", label: "Detailed" },
];

/** Text summarizer: picks the key sentences on your device. */
export function TextSummarizerEngine() {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [format, setFormat] = useState<SummaryFormat>("paragraph");
  const [length, setLength] = useState("40");

  const run = () => {
    const text = input.trim();
    if (text.length < 50) {
      toast.error("Paste at least 50 characters to summarize.");
      return;
    }
    const summary = summarize(text, format, Number(length));
    if (summary === null) toast.info("That text is already short.");
    setResults((r) => [...r, { id: `${Date.now()}`, format, source: words(text), summary: summary ?? text }]);
    setInput("");
  };

  return (
    <AiTool
      intro={<p className="text-sm text-muted-foreground">Paste an article, transcript or report. Nothing leaves your device.</p>}
      input={input}
      onInput={setInput}
      onSubmit={run}
      busyLabel="Summarizing"
      placeholder="Paste the text to summarize"
      extras={
        <>
          <Choice label="Format" value={format} options={FORMATS} onChange={setFormat} />
          {format !== "tldr" && <Choice label="Length" value={length} options={LENGTHS} onChange={setLength} />}
        </>
      }
    >
      {results.length
        ? results.map((r) => {
            const n = words(r.summary);
            const cut = r.source > 0 ? Math.max(0, Math.round((1 - n / r.source) * 100)) : 0;
            return (
              <AnswerCard
                key={r.id}
                title="Summary"
                meta={`${n} of ${r.source} words${cut > 0 ? ` · ${cut}% shorter` : ""}`}
                copyText={r.summary}
                filename={`summary-${r.format}.txt`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{r.summary}</p>
              </AnswerCard>
            );
          })
        : null}
    </AiTool>
  );
}
