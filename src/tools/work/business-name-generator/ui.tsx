"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiTool } from "@/components/templates/ai-tool";
import { generateBusinessName, BUSINESS_INDUSTRIES, type NamingStyle } from "@/tools/work/business-name-generator/engine";
import { AnswerCard, Choice } from "@/components/templates/answer-card";

const EXAMPLES = ["Green", "Nexus", "Spark", "Harbor", "Pixel"];

const STYLES: { id: NamingStyle; label: string }[] = [
  { id: "all", label: "Mix of styles" },
  { id: "compound", label: "Compound (NovaTech)" },
  { id: "corporate", label: "Two words (Tech Capital)" },
  { id: "minimal", label: "One word (Noviq)" },
  { id: "blended", label: "Prefix + word (Nova Cloud)" },
];

interface Batch {
  id: string;
  keyword: string;
  industry: string;
  names: string[];
}

/** Business name generator: batches of ideas from a keyword, industry and naming style. Runs on your device. */
export function BusinessNameGeneratorEngine() {
  const [input, setInput] = useState("");
  const [industry, setIndustry] = useState("Tech & AI");
  const [style, setStyle] = useState<NamingStyle>("all");
  const [batches, setBatches] = useState<Batch[]>([]);
  const [saved, setSaved] = useState<string[]>([]);

  const industries = [{ id: "any", label: "All industries" }, ...Object.keys(BUSINESS_INDUSTRIES).map((i) => ({ id: i, label: i }))];

  const run = () => {
    const keyword = input.trim();
    const names = generateBusinessName(industry === "any" ? undefined : industry, 16, keyword, style);
    setBatches((b) => [...b, { id: `${Date.now()}`, keyword, industry, names }]);
    setInput("");
  };

  const toggle = (n: string) => setSaved((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));

  return (
    <AiTool
      examples={EXAMPLES}
      input={input}
      onInput={setInput}
      onSubmit={run}
      busyLabel="Generating"
      placeholder="A keyword for your brand, e.g. Green or Spark"
      intro={<p className="text-sm text-muted-foreground">Type a word you like and get 16 name ideas. Pick an industry and style below.</p>}
      extras={
        <>
          <Choice label="Industry" value={industry} options={industries} onChange={setIndustry} />
          <Choice label="Style" value={style} options={STYLES} onChange={setStyle} />
        </>
      }
    >
      {batches.length
        ? batches.map((b, bi) => (
            <AnswerCard
              key={b.id}
              title={`Names for "${b.keyword}"`}
              meta={b.industry === "any" ? "All industries" : b.industry}
              copyText={b.names.join("\n")}
              filename="brand-names.txt"
              actions={
                bi === batches.length - 1 && saved.length > 0 ? (
                  <Button size="sm" variant="ghost" className="text-[13px]" onClick={() => navigator.clipboard.writeText(saved.join("\n"))}>
                    Copy {saved.length} saved
                  </Button>
                ) : null
              }
            >
              <ul className="grid gap-2 sm:grid-cols-2">
                {b.names.map((n) => {
                  const fav = saved.includes(n);
                  return (
                    <li key={n} className="flex items-center justify-between gap-2 rounded-lg border p-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{n}</p>
                        <a
                          href={`https://www.namecheap.com/domains/registration/results/?domain=${n.replace(/\s+/g, "").toLowerCase()}.com`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:underline"
                        >
                          Check .com <ExternalLink className="size-3" />
                        </a>
                      </div>
                      <Button size="icon-sm" variant="ghost" aria-label={fav ? "Remove from saved" : "Save name"} aria-pressed={fav} onClick={() => toggle(n)}>
                        {fav ? <BookmarkCheck className="text-warning" /> : <Bookmark />}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </AnswerCard>
          ))
        : null}
    </AiTool>
  );
}
