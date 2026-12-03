"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AiTool } from "@/components/templates/ai-tool";
import { paraphrase, type ParaphraseVariant } from "@/lib/ai/services/paraphrase-tool";
import { useAiQuota } from "@/lib/ai/use-ai-quota";
import { AnswerCard, Choice } from "@/components/templates/answer-card";

// ---------------------------------------------------------------------------
// Client-side fallback: Smart synonym & phrase restructuring
// ---------------------------------------------------------------------------

const RICH_SYNONYMS: Record<string, string[]> = {
  good: ["exceptional", "superb", "commendable", "optimal", "favorable"],
  bad: ["suboptimal", "unfavorable", "detrimental", "adverse", "inadequate"],
  big: ["substantial", "prominent", "significant", "considerable", "extensive"],
  small: ["modest", "compact", "concise", "marginal", "incremental"],
  important: ["critical", "pivotal", "vital", "essential", "paramount"],
  help: ["facilitate", "assist", "empower", "reinforce", "catalyze"],
  make: ["generate", "synthesize", "construct", "formulate", "establish"],
  use: ["leverage", "utilize", "deploy", "implement", "harness"],
  show: ["illustrate", "demonstrate", "exemplify", "reveal", "indicate"],
  get: ["acquire", "obtain", "derive", "secure", "attain"],
  say: ["articulate", "convey", "emphasize", "assert", "delineate"],
  think: ["assess", "determine", "evaluate", "consider", "hypothesize"],
  very: ["notably", "exceptionally", "remarkably", "substantially"],
  fast: ["rapid", "swift", "expeditious", "accelerated", "nimble"],
  problem: ["challenge", "bottleneck", "obstacle", "impediment", "friction"],
  start: ["commence", "initiate", "embark upon", "launch", "kick-off"],
  end: ["conclude", "culminate", "terminate", "finalize", "wrap up"],
};

function generateOfflineParaphrases(text: string, style: Mode): ParaphraseVariant[] {
  const words = text.split(/\b/);

  // 1. Synonym-enhanced variant
  const synWords = words.map((w) => {
    const l = w.toLowerCase();
    if (RICH_SYNONYMS[l] && Math.random() > 0.4) {
      const candidates = RICH_SYNONYMS[l];
      const rep = candidates[Math.floor(Math.random() * candidates.length)];
      return w[0] === w[0].toUpperCase() ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep;
    }
    return w;
  });
  const synText = synWords.join("");

  // 2. Academic / Formal variant
  const academicText = text
    .replace(/\b(a lot of|lots of)\b/gi, "a substantial volume of")
    .replace(/\b(in order to)\b/gi, "to")
    .replace(/\b(due to the fact that)\b/gi, "inasmuch as")
    .replace(/\b(think that|believe that)\b/gi, "contend that")
    .replace(/\b(good)\b/gi, "advantageous")
    .replace(/\b(bad)\b/gi, "detrimental")
    .replace(/\b(use)\b/gi, "utilize");

  // 3. Concise / Shortened variant
  const shortenedText = text
    .replace(/\b(very|really|quite|extremely|highly|absolutely|literally|basically)\s+/gi, "")
    .replace(/\b(in the process of)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  // 4. Expanded / Descriptive variant
  const expandedText = text
    .replace(/\b(important)\b/gi, "essential and of utmost priority")
    .replace(/\b(help)\b/gi, "provide valuable guidance and assist")
    .replace(/\b(grow)\b/gi, "expand sustainably and thrive");

  const results: ParaphraseVariant[] = [];

  if (style === "shorten") {
    results.push({
      text: shortenedText,
      style: "Concise",
      description: "Trimmed filler words and intensifiers",
    });
    results.push({
      text: synText,
      style: "Alternative",
      description: "Alternative vocabulary",
    });
  } else if (style === "academic") {
    results.push({
      text: academicText,
      style: "Academic",
      description: "Elevated scholarly tone and precise terminology",
    });
    results.push({
      text: synText,
      style: "Refined",
      description: "Formal vocabulary substitution",
    });
  } else if (style === "expand") {
    results.push({
      text: expandedText,
      style: "Comprehensive",
      description: "Elaborated context with deeper descriptive power",
    });
    results.push({
      text: synText,
      style: "Rich",
      description: "Enhanced phrasing",
    });
  } else {
    results.push({
      text: synText,
      style: "Natural Flow",
      description: "Smooth synonym replacement and readability",
    });
    results.push({
      text: academicText,
      style: "Formal Alternative",
      description: "Professional tone variation",
    });
    results.push({
      text: shortenedText,
      style: "Punchy & Direct",
      description: "Direct and fluff-free",
    });
  }

  return results;
}

type Mode = "standard" | "fluent" | "academic" | "creative" | "shorten" | "expand";

const MODES: { id: Mode; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "fluent", label: "Fluent" },
  { id: "academic", label: "Academic" },
  { id: "creative", label: "Creative" },
  { id: "shorten", label: "Shorten" },
  { id: "expand", label: "Expand" },
];

const EXAMPLES = [
  "We think this is a very important problem and we need to help our users.",
  "The meeting was good, and a lot of people showed up to use the new tool.",
];

interface Entry {
  id: string;
  source: string;
  variants: ParaphraseVariant[];
  best: number;
  offline: boolean;
}

const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

/** Paraphraser: several rewrites per request, with an offline fallback when AI is unavailable. */
export function ParaphraseToolEngine() {
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>("standard");
  const { refresh } = useAiQuota();

  const run = async () => {
    const text = input.trim();
    if (!text) return;
    setBusy(true);
    try {
      let entry: Entry;
      try {
        const r = await paraphrase({ text, mode });
        entry = { id: `${Date.now()}`, source: text, variants: r.variants, best: r.bestPick, offline: false };
        await refresh();
      } catch {
        entry = { id: `${Date.now()}`, source: text, variants: generateOfflineParaphrases(text, mode), best: 0, offline: true };
        toast.info("AI is unavailable, so these are offline variations.");
      }
      setEntries((p) => [...p, entry]);
      setInput("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AiTool
      examples={EXAMPLES}
      input={input}
      onInput={setInput}
      onSubmit={run}
      busy={busy}
      busyLabel="Rewriting"
      placeholder="Paste a sentence or paragraph to rewrite"
      extras={<Choice label="Style" value={mode} options={MODES} onChange={setMode} />}
    >
      {entries.length
        ? entries.map((e) => (
            <div key={e.id} className="space-y-3">
              <p className="text-[13px] text-muted-foreground">
                {e.offline ? "Offline variations" : "Variations"} for: <span className="text-foreground">{e.source.length > 120 ? `${e.source.slice(0, 120)}…` : e.source}</span>
              </p>
              {e.variants.map((v, i) => {
                const n = words(v.text);
                const diff = n - words(e.source);
                return (
                  <AnswerCard
                    key={i}
                    title={i === e.best ? `${v.style} · Best pick` : v.style}
                    meta={`${v.description} · ${n} words (${diff >= 0 ? "+" : ""}${diff})`}
                    copyText={v.text}
                    filename="paraphrase.txt"
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{v.text}</p>
                  </AnswerCard>
                );
              })}
            </div>
          ))
        : null}
    </AiTool>
  );
}
