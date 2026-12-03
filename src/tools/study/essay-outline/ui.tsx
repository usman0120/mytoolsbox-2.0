"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AiTool } from "@/components/templates/ai-tool";
import { AiMarkdown } from "@/components/ai/ai-markdown";
import { streamAiTask } from "@/lib/ai/tasks-client";
import { download } from "@/lib/image/canvas";
import { useSavedItem } from "@/lib/workspace/use-saved-item";

const TYPES: [string, string][] = [
  ["argumentative", "Argumentative"],
  ["persuasive", "Persuasive"],
  ["expository", "Expository (explain)"],
  ["compare-contrast", "Compare and contrast"],
  ["cause-effect", "Cause and effect"],
  ["research", "Research paper"],
  ["narrative", "Narrative"],
];
const LEVELS: [string, string][] = [
  ["school", "School"],
  ["college", "College / A-level"],
  ["university", "University"],
  ["graduate", "Postgraduate"],
];
const LENGTHS = ["500", "1000", "1500", "2000", "3000", "5000"];
const EXAMPLES = ["Should homework be banned in primary schools?", "The impact of social media on teenage mental health", "Renewable energy in developing countries"];

const selectClass = "h-8 max-w-[9.5rem] rounded-lg border bg-background px-1.5 text-[13px]";

interface Outline {
  id: string;
  topic: string;
  text: string;
}

export function EssayOutline() {
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("argumentative");
  const [level, setLevel] = useState("university");
  const [words, setWords] = useState("1500");
  const [outlines, setOutlines] = useState<Outline[]>([]);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const { save, saving } = useSavedItem("ai", "study.essay-outline", () => undefined);

  const run = async (question = topic) => {
    const q = question.trim();
    if (!q) return;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    const id = `${Date.now()}`;
    setBusy(true);
    setOutlines((prev) => [...prev, { id, topic: q, text: "" }]);
    const update = (text: string) => setOutlines((prev) => prev.map((o) => (o.id === id ? { ...o, text } : o)));
    try {
      const { text } = await streamAiTask("essay.outline", q, { type, level, words }, update, ctl.signal);
      update(text);
      setTopic("");
    } catch (e) {
      setOutlines((prev) => prev.filter((o) => o.id !== id));
      if (!ctl.signal.aborted) toast.error(e instanceof Error ? e.message : "Couldn't write the outline. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AiTool
      examples={EXAMPLES}
      input={topic}
      onInput={setTopic}
      onSubmit={() => void run()}
      busy={busy}
      busyLabel="Planning"
      placeholder="Paste your essay question or topic"
      intro={<p className="text-sm text-muted-foreground">Get a thesis, sections with points and evidence to find, and a word budget. It plans your own essay and never invents citations.</p>}
      extras={
        <>
          <select aria-label="Essay type" value={type} onChange={(e) => setType(e.target.value)} className={selectClass}>
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)} className={selectClass}>
            {LEVELS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select aria-label="Length" value={words} onChange={(e) => setWords(e.target.value)} className={selectClass}>
            {LENGTHS.map((w) => (
              <option key={w} value={w}>
                {Number(w).toLocaleString("en-US")} words
              </option>
            ))}
          </select>
        </>
      }
    >
      {outlines.length
        ? outlines.map((o) => (
            <article key={o.id} className="rounded-xl border bg-card">
              <header className="flex flex-wrap items-center gap-2 border-b p-3">
                <p className="min-w-0 flex-1 break-words text-sm font-medium">{o.topic}</p>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" disabled={busy} title={busy ? "Wait for the outline to finish" : undefined} onClick={() => navigator.clipboard.writeText(o.text).then(() => toast.success("Outline copied"))}>
                    Copy
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} title={busy ? "Wait for the outline to finish" : undefined} onClick={() => download(new Blob([o.text], { type: "text/markdown" }), "essay-outline.md")}>
                    Download
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy || saving} title={busy ? "Wait for the outline to finish" : undefined} onClick={() => save(`Outline: ${o.topic.slice(0, 80)}`, o.text, { asNew: true })}>
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" disabled={busy} title={busy ? "Wait for the outline to finish" : undefined} onClick={() => void run(o.topic)}>
                    Regenerate
                  </Button>
                </div>
              </header>
              {o.text ? <AiMarkdown text={o.text} className="p-5" /> : <p className="p-5 text-sm text-muted-foreground">Planning your essay…</p>}
            </article>
          ))
        : null}
    </AiTool>
  );
}
