"use client";

import { useState } from "react";
import { toast } from "sonner";
import { generateStudyNotes } from "@/lib/ai/study-generators";
import { AiMarkdown } from "@/components/ai/ai-markdown";

import { Button } from "@/components/ui/button";
import { AiTool } from "@/components/templates/ai-tool";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Copy, Check, Download, FileText, BookOpen,
  ListChecks, Lightbulb, PenLine,
} from "lucide-react";

interface GeneratedNote {
  id: string;
  title: string;
  topic: string;
  format: string;
  content: string;
  keyPoints: string[];
  summary: string;
  createdAt: string;
}

const NOTE_FORMATS = [
  { value: "bullet", label: "Bullet Points", icon: ListChecks },
  { value: "outline", label: "Outline", icon: BookOpen },
  { value: "summary", label: "Summary", icon: FileText },
  { value: "detailed", label: "Detailed Notes", icon: PenLine },
];

const SAMPLE_TOPICS = [
  "Photosynthesis Process",
  "French Revolution Causes",
  "Newton's Laws of Motion",
  "Machine Learning Basics",
  "World War II Timeline",
  "Cell Division: Mitosis & Meiosis",
  "Shakespeare's Hamlet Analysis",
  "Database Normalization",
];

function generateId(): string {
  return `note_${Math.random().toString(36).slice(2, 10)}`;
}

export function AINotesGeneratorEngine() {
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState("bullet");
  const [isGenerating, setIsGenerating] = useState(false);
  const [notes, setNotes] = useState<GeneratedNote[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setIsGenerating(true);

    let result;
    try {
      result = await generateStudyNotes(topic, format);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't generate notes. Try again.");
      setIsGenerating(false);
      return;
    }
    const { content, keyPoints, summary } = result;
    const note: GeneratedNote = {
      id: generateId(),
      title: `${topic} - ${format.charAt(0).toUpperCase() + format.slice(1)} Notes`,
      topic,
      format,
      content,
      keyPoints,
      summary,
      createdAt: new Date().toISOString(),
    };

    setNotes(prev => [...prev, note]);
    setTopic("");
    setIsGenerating(false);
  };

  const copyContent = (note: GeneratedNote) => {
    navigator.clipboard.writeText(note.content);
    setCopiedId(note.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const downloadNote = (note: GeneratedNote) => {
    const blob = new Blob([note.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${note.title.replace(/\s+/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AiTool
      examples={SAMPLE_TOPICS}
      input={topic}
      onInput={setTopic}
      onSubmit={handleGenerate}
      busy={isGenerating}
      busyLabel="Writing notes"
      placeholder="Type a topic to make notes on"
      extras={
        <Select value={format} onValueChange={(v) => setFormat(v || "bullet")}>
          <SelectTrigger className="h-9 w-auto gap-2 text-[13px]" aria-label="Note format">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {NOTE_FORMATS.map(f => (
              <SelectItem key={f.value} value={f.value}>
                <span className="flex items-center gap-2">
                  <f.icon className="h-3.5 w-3.5" /> {f.label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      {notes.length > 0
        ? notes.map(note => (
            <article key={note.id} className="rounded-xl border bg-card">
              <header className="flex items-start gap-3 border-b p-4">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold">{note.title}</h3>
                  <Badge variant="outline" className="mt-1 text-[13px]">
                    {NOTE_FORMATS.find(f => f.value === note.format)?.label}
                  </Badge>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label="Copy notes" onClick={() => copyContent(note)}>
                    {copiedId === note.id ? <Check /> : <Copy />}
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Download notes" onClick={() => downloadNote(note)}>
                    <Download />
                  </Button>
                </div>
              </header>
              <div className="space-y-4 p-4">
                {note.keyPoints.length > 0 && (
                  <div>
                    <p className="mb-1 flex items-center gap-1 text-[13px] font-medium text-muted-foreground">
                      <Lightbulb className="h-3.5 w-3.5" /> Key points
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {note.keyPoints.map((kp, i) => (
                        <Badge key={i} variant="secondary" className="text-[13px]">{kp}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                <AiMarkdown text={note.content} className="text-sm" />
              </div>
            </article>
          ))
        : null}
    </AiTool>
  );
}
