"use client";

import { useState } from "react";
import { Printer, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiTool } from "@/components/templates/ai-tool";
import { AnswerCard, Choice } from "@/components/templates/answer-card";

type Tone = "professional" | "enthusiastic" | "confident" | "creative";

interface Profile {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  hiringManager: string;
}

interface Letter {
  id: string;
  company: string;
  text: string;
}

const STORAGE_KEY = "mytoolsbox-cover-letter-profile";
const EMPTY: Profile = { fullName: "", email: "", phone: "", location: "", hiringManager: "" };
const EXAMPLES = ["Staff Software Engineer at Northwind", "Marketing Manager at Contoso", "Product Designer"];
const TONES: { id: Tone; label: string }[] = [
  { id: "professional", label: "Professional" },
  { id: "enthusiastic", label: "Enthusiastic" },
  { id: "confident", label: "Confident" },
  { id: "creative", label: "Creative" },
];

const TONE_TEMPLATES: Record<string, { opening: string; body: string; closing: string }> = {
  professional: {
    opening:
      "I am writing to submit my application for the [Job Title] position at [Company Name]. With a proven track record in technical leadership and scalable execution, I am confident in my ability to immediately deliver tangible value to your organization.",
    body:
      "Throughout my career, I have focused on solving high-impact operational and architectural challenges. In my recent roles, I have spearheaded cross-functional initiatives that directly increased system efficiency and reduced customer friction. I deeply admire [Company Name]'s market position and believe my background aligns directly with your strategic goals.",
    closing:
      "I would appreciate the opportunity to discuss how my skill set and experience can support [Company Name]'s continued expansion. Thank you for your time and review. I look forward to speaking with you.",
  },
  enthusiastic: {
    opening:
      "I was thrilled to discover the [Job Title] opening at [Company Name]! As an avid user and genuine admirer of your team's mission, I could not imagine a more exciting opportunity to dedicate my passion and craft.",
    body:
      "What excites me most about [Company Name] is your commitment to exceptional product craft. Over the past several years, I have honed my capabilities in building beloved user experiences and robust backend workflows. I thrive in energetic environments where high autonomy and creative problem-solving are valued.",
    closing:
      "I would love the chance to channel my energy and dedication into [Company Name]'s mission. Thank you so much for reviewing my application, and I can't wait for the chance to connect!",
  },
  confident: {
    opening:
      "I am applying for the [Job Title] position at [Company Name] with a demonstrable record of delivering measurable commercial and engineering outcomes under tight constraints.",
    body:
      "My approach is rooted in accountability, quantitative metrics, and rapid iteration. In my prior engagements, I have repeatedly turned ambiguous briefs into high-performing systems that cut costs and boosted annual revenues. I understand exactly what this role demands and possess the expertise to hit the ground running from day one.",
    closing:
      "I am ready to deliver immediate results for [Company Name]. Let's arrange a time to discuss how my track record will translate into quantifiable success for your team.",
  },
  creative: {
    opening:
      "What if your next [Job Title] could bring not only deep technical execution, but an entirely fresh vantage point on how [Company Name] tackles its biggest milestones?",
    body:
      "My career path has been defined by questioning standard assumptions and finding elegant, unconventional solutions. Where others see friction, I see opportunities to craft delightful experiences that surprise and engage customers. Joining [Company Name] offers the perfect canvas to push those boundaries even further.",
    closing:
      "Let's build something truly memorable together. I look forward to exploring how my creative perspective and technical rigor can elevate [Company Name].",
  },
};

function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** "Role at Company" -> parts. Without " at ", the whole text is the role. */
function parseTarget(text: string): { jobTitle: string; company: string } {
  const m = text.match(/^(.*?)\s+(?:at|@)\s+(.+)$/i);
  return m ? { jobTitle: m[1].trim(), company: m[2].trim() } : { jobTitle: text.trim(), company: "" };
}

function buildLetter(p: Profile, tone: Tone, jobTitle: string, company: string): string {
  const t = TONE_TEMPLATES[tone];
  const fill = (s: string) => s.replace(/\[Job Title\]/g, jobTitle).replace(/\[Company Name\]/g, company || "your company");
  const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const contact = [p.email, p.phone, p.location].filter(Boolean).join("  •  ");
  const name = p.fullName || "[Your Name]";
  return [
    name,
    contact,
    "",
    date,
    "",
    company || "[Company Name]",
    "",
    p.hiringManager ? `Dear ${p.hiringManager},` : "Dear Hiring Team,",
    "",
    fill(t.opening),
    "",
    fill(t.body),
    "",
    fill(t.closing),
    "",
    "Sincerely,",
    "",
    name,
  ].join("\n");
}

function printLetter(text: string) {
  const win = window.open("", "_blank");
  if (!win) return;
  const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Cover letter</title><style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;padding:20px;line-height:1.7;font-size:14px;color:#1e293b}pre{white-space:pre-wrap;font-family:inherit}</style></head><body><pre>${safe}</pre></body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

const FIELDS: { key: keyof Profile; label: string }[] = [
  { key: "fullName", label: "Full name" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "location", label: "Location (City, State)" },
  { key: "hiringManager", label: "Hiring manager or team (optional)" },
];

/** Cover letter generator: a letter from your role, company and tone. Details stay on your device. */
export function CoverLetterGeneratorEngine() {
  const [input, setInput] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [showProfile, setShowProfile] = useState(false);
  const [letters, setLetters] = useState<Letter[]>([]);

  const setField = (k: keyof Profile, v: string) =>
    setProfile((p) => {
      const next = { ...p, [k]: v };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage can be unavailable; the details just won't be remembered.
      }
      return next;
    });

  const run = () => {
    const { jobTitle, company } = parseTarget(input);
    setLetters((l) => [...l, { id: `${Date.now()}`, company, text: buildLetter(profile, tone, jobTitle, company) }]);
    setInput("");
  };

  const profilePanel = showProfile ? (
    <div className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-2">
      {FIELDS.map((f) => (
        <label key={f.key} className="text-[13px] text-muted-foreground">
          {f.label}
          <input
            value={profile[f.key]}
            onChange={(e) => setField(f.key, e.target.value)}
            className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm text-foreground"
          />
        </label>
      ))}
    </div>
  ) : null;

  return (
    <AiTool
      examples={EXAMPLES}
      input={input}
      onInput={setInput}
      onSubmit={run}
      busyLabel="Writing"
      placeholder="Job title at Company, e.g. Designer at Contoso"
      intro={profilePanel}
      extras={
        <>
          <Choice label="Tone" value={tone} options={TONES} onChange={setTone} />
          <Button type="button" size="sm" variant="ghost" className="gap-1.5" aria-pressed={showProfile} onClick={() => setShowProfile((v) => !v)}>
            <UserRound className="size-4" /> Your details
          </Button>
        </>
      }
    >
      {letters.length
        ? [
            profilePanel,
            ...letters.map((l) => (
              <AnswerCard
                key={l.id}
                title={l.company ? `Cover letter for ${l.company}` : "Cover letter"}
                copyText={l.text}
                filename={`cover-letter-${l.company.replace(/\s+/g, "-").toLowerCase() || "draft"}.txt`}
                actions={
                  <Button size="icon-sm" variant="ghost" aria-label="Print or save as PDF" onClick={() => printLetter(l.text)}>
                    <Printer />
                  </Button>
                }
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{l.text}</p>
              </AnswerCard>
            )),
          ]
        : null}
    </AiTool>
  );
}
