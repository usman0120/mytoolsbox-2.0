"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AiTool } from "@/components/templates/ai-tool";
import { useAiQuota } from "@/lib/ai/use-ai-quota";
import { completeViaServer } from "@/lib/ai";
import {
  PLATFORM_CONFIGS,
  CONTENT_TYPES,
  HASHTAG_SUGGESTIONS,
  generatePostContent,
  type SocialMediaPost,
} from "@/tools/work/social-media-post-generator/engine";
import { AnswerCard, Choice } from "@/components/templates/answer-card";

const EXAMPLES = ["Launching our new AI code reviewer", "5 lessons from a year of remote work", "We just hit 10,000 customers"];

const opts = (list: string[], label?: (k: string) => string) => list.map((k) => ({ id: k, label: label ? label(k) : k }));

/** Social post generator: a post and hashtags per request, with an offline template as fallback. */
export function SocialMediaContentGeneratorEngine() {
  const [input, setInput] = useState("");
  const [platform, setPlatform] = useState("LinkedIn");
  const [contentType, setContentType] = useState("Educational");
  const [industry, setIndustry] = useState("Tech");
  const [cta, setCta] = useState("");
  const [posts, setPosts] = useState<SocialMediaPost[]>([]);
  const [busy, setBusy] = useState(false);
  const { refresh } = useAiQuota();

  const run = async () => {
    const topic = input.trim();
    if (!topic) return;
    setBusy(true);
    try {
      let post: SocialMediaPost;
      try {
        const prompt = `Create a viral, high-converting ${platform} post about: "${topic}".\nContent Angle: ${contentType}\nIndustry: ${industry}${cta ? `\nCall to action: ${cta}` : ""}\nFormat with engaging line breaks, emojis, and include 3-5 relevant hashtags at the end.`;
        const ai = await completeViaServer({ promptKey: "social-post", prompt, tier: "cheap", temperature: 0.7 });
        if (!ai?.text) throw new Error("Empty response");
        const text = ai.text.trim();
        const tags = (text.match(/#[a-zA-Z0-9_]+/g) || []).slice(0, 5);
        post = {
          id: `post_${Date.now()}`,
          platform,
          content: text.replace(/#[a-zA-Z0-9_]+/g, "").trim() || text,
          hashtags: tags.length > 0 ? tags : [`#${industry.replace(/\s+/g, "")}`, `#${contentType.replace(/\s+/g, "")}`, "#Innovation"],
          contentType,
          characterCount: text.length,
        };
        await refresh();
      } catch {
        post = generatePostContent(topic, platform, contentType, industry, cta);
        toast.info("AI is unavailable, so this used an offline template.");
      }
      setPosts((p) => [...p, post]);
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
      busyLabel="Writing"
      placeholder="What is the post about?"
      intro={
        <input
          value={cta}
          onChange={(e) => setCta(e.target.value)}
          placeholder="Call to action (optional), e.g. Link in bio"
          aria-label="Call to action"
          className="h-10 w-full rounded-lg border bg-card px-3 text-sm"
        />
      }
      extras={
        <>
          <Choice label="Platform" value={platform} options={opts(Object.keys(PLATFORM_CONFIGS), (k) => PLATFORM_CONFIGS[k].name)} onChange={setPlatform} />
          <Choice label="Angle" value={contentType} options={opts(CONTENT_TYPES)} onChange={setContentType} />
          <Choice label="Niche" value={industry} options={opts(Object.keys(HASHTAG_SUGGESTIONS))} onChange={setIndustry} />
        </>
      }
    >
      {posts.length
        ? posts.map((post) => {
            const max = PLATFORM_CONFIGS[post.platform]?.maxChars;
            const over = max !== undefined && post.content.length > max;
            return (
              <AnswerCard
                key={post.id}
                title={`${post.platform} · ${post.contentType}`}
                meta={
                  max !== undefined ? (
                    <span className={over ? "font-medium text-destructive" : undefined}>
                      {post.content.length} / {max} characters
                    </span>
                  ) : undefined
                }
                copyText={`${post.content}\n\n${post.hashtags.join(" ")}`}
                filename={`post-${post.platform.toLowerCase()}.txt`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
                <p className="mt-3 flex flex-wrap gap-2 border-t pt-3 text-[13px] text-primary">
                  {post.hashtags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </p>
              </AnswerCard>
            );
          })
        : null}
    </AiTool>
  );
}
