"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AiTool } from "@/components/templates/ai-tool";
import { checkGrammar, type GrammarIssue } from "@/lib/ai/services/grammar-checker";
import { useAiQuota } from "@/lib/ai/use-ai-quota";
import { AnswerCard, Choice } from "@/components/templates/answer-card";

// ---------------------------------------------------------------------------
// Client-side rule-based checker
// ---------------------------------------------------------------------------

interface RuleIssue {
  type: "spelling" | "grammar" | "style" | "punctuation";
  original: string;
  suggestion: string;
  explanation: string;
  offset: number;
  length: number;
}

const EXTENDED_MISTAKES: {
  pattern: RegExp;
  replacement: string;
  explanation: string;
  type: RuleIssue["type"];
}[] = [
  { pattern: /\btheir\s+going\b/gi, replacement: "they're going", explanation: '"Their" is possessive; use "they\'re" (they are).', type: "grammar" },
  { pattern: /\byour\s+going\b/gi, replacement: "you're going", explanation: '"Your" is possessive; use "you\'re" (you are).', type: "grammar" },
  { pattern: /\bits\s+a\b/gi, replacement: "it's a", explanation: '"Its" is possessive; use "it\'s" (it is).', type: "grammar" },
  { pattern: /\bwould of\b/gi, replacement: "would have", explanation: '"Would of" is incorrect; use "would have".', type: "grammar" },
  { pattern: /\bcould of\b/gi, replacement: "could have", explanation: '"Could of" is incorrect; use "could have".', type: "grammar" },
  { pattern: /\bshould of\b/gi, replacement: "should have", explanation: '"Should of" is incorrect; use "should have".', type: "grammar" },
  { pattern: /\baffect\s+(the|a|an)\b/gi, replacement: "effect $1", explanation: '"Affect" is usually a verb; "effect" is usually a noun.', type: "grammar" },
  { pattern: /\bthe\s+affect\b/gi, replacement: "the effect", explanation: 'Use "effect" as a noun following an article.', type: "grammar" },
  { pattern: /\bthen\s+(I|we|they|he|she)\b/gi, replacement: "then $1", explanation: 'Check distinction between "than" (comparison) and "then" (time).', type: "grammar" },
  { pattern: /\bmore\s+better\b/gi, replacement: "better", explanation: '"Better" is already comparative; omit "more".', type: "grammar" },
  { pattern: /\bmost\s+best\b/gi, replacement: "best", explanation: '"Best" is already superlative; omit "most".', type: "grammar" },
  { pattern: /\b(very|extremely)\s+unique\b/gi, replacement: "unique", explanation: '"Unique" is absolute and cannot be graded.', type: "style" },
  { pattern: /\bless\s+people\b/gi, replacement: "fewer people", explanation: 'Use "fewer" for countable items like people.', type: "grammar" },
  { pattern: /\bamount\s+of\s+people\b/gi, replacement: "number of people", explanation: 'Use "number of" for countable nouns.', type: "grammar" },
  { pattern: /\blaying\s+down\b/gi, replacement: "lying down", explanation: 'Use "lying" for resting; "laying" requires an object.', type: "grammar" },
  // Common misspellings
  { pattern: /\b(?:alot)\b/gi, replacement: "a lot", explanation: '"Alot" is not a word; use "a lot".', type: "spelling" },
  { pattern: /\b(?:recieve|recieved|recieving)\b/gi, replacement: "receive", explanation: 'Spelling rule: "i before e except after c".', type: "spelling" },
  { pattern: /\b(?:seperate|seperated)\b/gi, replacement: "separate", explanation: 'Common misspelling of "separate".', type: "spelling" },
  { pattern: /\b(?:definately|definitley)\b/gi, replacement: "definitely", explanation: 'Common misspelling of "definitely".', type: "spelling" },
  { pattern: /\b(?:occured|ocurred)\b/gi, replacement: "occurred", explanation: 'Spelling error: double "c" and double "r" in "occurred".', type: "spelling" },
  { pattern: /\b(?:untill)\b/gi, replacement: "until", explanation: 'Spelling error: "until" ends with a single "l".', type: "spelling" },
  { pattern: /\b(?:goverment)\b/gi, replacement: "government", explanation: 'Missing "n" in "government".', type: "spelling" },
  { pattern: /\b(?:tommorrow|tomorow)\b/gi, replacement: "tomorrow", explanation: 'Spelling error: single "m", double "r" in "tomorrow".', type: "spelling" },
  { pattern: /\b(?:accommodate|accomodate)\b/gi, replacement: "accommodate", explanation: 'Double "c" and double "m" in "accommodate".', type: "spelling" },
  { pattern: /\b(?:embarass|embarassed)\b/gi, replacement: "embarrass", explanation: 'Double "r" and double "s" in "embarrass".', type: "spelling" },
  { pattern: /\b(?:truely)\b/gi, replacement: "truly", explanation: 'Drop the "e" in "truly".', type: "spelling" },
  { pattern: /\b(?:loose\s+money)\b/gi, replacement: "lose money", explanation: '"Loose" is untied; use "lose" for misplacing or forfeiting.', type: "spelling" },
  // Repeated words
  { pattern: /\b(\w+)\s+\1\b/gi, replacement: "$1", explanation: "Repeated duplicate word detected.", type: "grammar" },
];

function runClientGrammarCheck(text: string): { correctedText: string; issues: RuleIssue[] } {
  let corrected = text;
  const issues: RuleIssue[] = [];

  for (const rule of EXTENDED_MISTAKES) {
    const match = rule.pattern.exec(text);
    if (match) {
      const suggestion = match[0].replace(rule.pattern, rule.replacement);
      issues.push({
        type: rule.type,
        original: match[0],
        suggestion,
        explanation: rule.explanation,
        offset: match.index,
        length: match[0].length,
      });
      corrected = corrected.replace(rule.pattern, rule.replacement);
      rule.pattern.lastIndex = 0;
    }
  }

  // Consecutive spaces
  const doubleSpaceRegex = /[ \t]{2,}/g;
  let dsMatch: RegExpExecArray | null;
  while ((dsMatch = doubleSpaceRegex.exec(text)) !== null) {
    issues.push({
      type: "style",
      original: dsMatch[0],
      suggestion: " ",
      explanation: "Multiple consecutive spaces detected.",
      offset: dsMatch.index,
      length: dsMatch[0].length,
    });
  }
  corrected = corrected.replace(/[ \t]{2,}/g, " ");

  // Missing capital letter at sentence start
  if (text.length > 0 && /^[a-z]/.test(text.trimStart())) {
    const trimmedStart = text.trimStart();
    const offset = text.indexOf(trimmedStart);
    issues.push({
      type: "punctuation",
      original: trimmedStart[0],
      suggestion: trimmedStart[0].toUpperCase(),
      explanation: "Sentences should start with a capitalized letter.",
      offset,
      length: 1,
    });
    corrected = corrected.trimStart();
    corrected = corrected[0].toUpperCase() + corrected.slice(1);
  }

  return { correctedText: corrected, issues };
}


type Mode = "proofread" | "concise" | "formal" | "casual";

const MODES: { id: Mode; label: string }[] = [
  { id: "proofread", label: "Proofread" },
  { id: "concise", label: "Concise" },
  { id: "formal", label: "Formal" },
  { id: "casual", label: "Casual" },
];

const EXAMPLES = [
  "i recieve alot of emails and I would of replied untill tomorow.",
  "Their going to the the meeting, and its a very unique chance.",
];

interface Entry {
  id: string;
  source: string;
  output: string;
  issues: GrammarIssue[];
  summary: string;
  offline: boolean;
}

/** Grammar checker: corrected text plus a list of fixes, with an offline rule check as fallback. */
export function GrammarCheckerEngine() {
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>("proofread");
  const { refresh } = useAiQuota();

  const run = async () => {
    const text = input.trim();
    if (!text) return;
    setBusy(true);
    try {
      let entry: Entry;
      try {
        const r = await checkGrammar({ text, mode });
        entry = { id: `${Date.now()}`, source: text, output: r.correctedText, issues: r.issues, summary: r.summary, offline: false };
        await refresh();
      } catch {
        const r = runClientGrammarCheck(text);
        entry = { id: `${Date.now()}`, source: text, output: r.correctedText, issues: r.issues as GrammarIssue[], summary: "Offline rule check completed.", offline: true };
        toast.info("AI is unavailable, so this used offline rules.");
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
      busyLabel="Checking"
      placeholder="Paste text to check spelling and grammar"
      extras={<Choice label="Tone" value={mode} options={MODES} onChange={setMode} />}
    >
      {entries.length
        ? entries.map((e) => (
            <AnswerCard
              key={e.id}
              title="Corrected text"
              meta={`${e.issues.length} ${e.issues.length === 1 ? "issue" : "issues"} found${e.offline ? " · offline rules" : ""}`}
              copyText={e.output}
              filename="proofread.txt"
            >
              {e.summary && <p className="mb-3 text-[13px] text-muted-foreground">{e.summary}</p>}
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{e.output}</p>
              {e.issues.length > 0 && (
                <details className="mt-4 border-t pt-3">
                  <summary className="cursor-pointer text-sm font-semibold">What changed ({e.issues.length})</summary>
                  <ul className="mt-3 space-y-2.5">
                    {e.issues.map((issue, i) => (
                      <li key={i} className="text-[13px]">
                        <span className="rounded bg-muted px-1.5 py-0.5 capitalize">{issue.type}</span>{" "}
                        <span className="font-mono text-destructive line-through">{issue.original}</span>
                        {" → "}
                        <span className="font-mono font-semibold text-success">{issue.suggestion}</span>
                        <p className="mt-1 text-muted-foreground">{issue.explanation}</p>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </AnswerCard>
          ))
        : null}
    </AiTool>
  );
}
