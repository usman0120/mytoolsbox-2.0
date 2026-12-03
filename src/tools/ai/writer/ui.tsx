"use client";

import { useState, useCallback, useRef, useEffect, useSyncExternalStore } from "react";
import {
  Copy, Trash2, Download, RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiTool } from "@/components/templates/ai-tool";
import { toast } from "sonner";
import { useAiQuota } from "@/lib/ai/use-ai-quota";
import { completeViaServer } from "@/lib/ai";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

const EXAMPLES = ["Write a polite email asking for a deadline extension", "Summarize the pros and cons of remote work", "Give me 5 blog post ideas about budgeting", "Rewrite this to sound more friendly: Send me the report."];

const STORAGE_KEY = "mytoolsbox-ai-chat";
const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function loadMessages(): { messages: Message[]; storageError: string | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { messages: [], storageError: null };
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every((message) =>
      message && typeof message.id === "string" &&
      (message.role === "user" || message.role === "assistant") &&
      typeof message.content === "string" &&
      typeof message.timestamp === "number" && Number.isFinite(new Date(message.timestamp).getTime())
    )) throw new Error("Invalid saved chat");
    return { messages: parsed, storageError: null };
  } catch {
    return { messages: [], storageError: "Saved chat could not be read. Existing data is unchanged; this conversation will stay in memory." };
  }
}

function saveMessages(messages: Message[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    toast.error("Chat cannot be saved on this device. Your conversation remains available here.");
  }
}

export function AITextGeneratorEngine() {
  const hydrated = useSyncExternalStore(subscribeToHydration, clientSnapshot, serverSnapshot);
  const [savedChat] = useState(loadMessages);
  const [messages, setMessages] = useState<Message[]>(savedChat.messages);
  const visibleMessages = hydrated ? messages : [];
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedMessage, setFailedMessage] = useState<Message | null>(null);
  const historyChangedRef = useRef(false);
  const sendingRef = useRef(false);
  const { refresh } = useAiQuota();

  useEffect(() => {
    if (historyChangedRef.current && !savedChat.storageError) saveMessages(messages);
  }, [messages, savedChat.storageError]);

  const handleSend = useCallback(async (retryMessage?: Message) => {
    const text = retryMessage?.content ?? input.trim();
    if (!text || sendingRef.current) return;
    sendingRef.current = true;

    const userMsg: Message = {
      id: Date.now().toString(36),
      role: "user",
      content: text,
      timestamp: Date.now(),
    };

    historyChangedRef.current = true;
    if (!retryMessage) setMessages((prev) => [...prev, userMsg]);
    setError(null);
    setIsLoading(true);

    try {
      const history = retryMessage ? messages.filter((message) => message.id !== retryMessage.id) : messages;
      const contextHistory = history.slice(-4).map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n");
      const fullPrompt = contextHistory ? `${contextHistory}\nUser: ${text}\nAssistant:` : text;

      const aiRes = await completeViaServer({
        promptKey: "writer",
        prompt: fullPrompt,
        tier: "cheap",
        temperature: 0.7,
      });

      const responseText = aiRes?.text?.trim();
      if (!responseText) throw new Error("The AI provider returned an empty response. No reply was generated.");

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(36),
        role: "assistant",
        content: responseText,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setInput("");
      setFailedMessage(null);
      try {
        await refresh();
      } catch {
        toast.error("Reply received, but the AI allowance could not be refreshed.");
      }
    } catch (failure) {
      const detail = failure instanceof Error ? failure.message : "The AI request failed. Please try again.";
      const status = typeof failure === "object" && failure !== null && "status" in failure ? Number(failure.status) : undefined;
      if (status === 429 || /429|too many|rate limit|limit/i.test(detail)) setError(detail);
      else if (status === 503 || /\b503\b|no ai providers?|no ai provider available/i.test(detail)) setError("AI service unavailable (503). Please try again later.");
      else setError(detail);
      setFailedMessage(retryMessage ?? userMsg);
    } finally {
      sendingRef.current = false;
      setIsLoading(false);
    }
  }, [input, messages, refresh]);

  const handleClear = useCallback(() => {
    if (sendingRef.current) return;
    historyChangedRef.current = true;
    setMessages([]);
    setError(null);
    setFailedMessage(null);
    toast.success("Chat cleared.");
  }, []);

  const handleExport = useCallback(() => {
    const text = messages
      .map((m) => `[${m.role === "user" ? "You" : "AI"}] ${new Date(m.timestamp).toLocaleTimeString()}\n${m.content}`)
      .join("\n\n---\n\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chat-${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Chat exported!");
  }, [messages]);

  const handleCopy = useCallback(async (content: string) => {
    await navigator.clipboard.writeText(content);
    toast.success("Copied!");
  }, []);

  const retry = failedMessage;
  return (
    <AiTool
      examples={EXAMPLES}
      input={input}
      onInput={setInput}
      onSubmit={() => handleSend(failedMessage?.content === input.trim() ? failedMessage : undefined)}
      busy={isLoading}
      busyLabel="Waiting for reply"
      placeholder="Ask for a draft, a rewrite or ideas"
      extras={
        visibleMessages.length > 0 ? (
          <>
            <Button type="button" variant="ghost" size="sm" className="gap-1.5" onClick={handleExport}>
              <Download className="size-4" aria-hidden="true" />Export
            </Button>
            <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-destructive" onClick={handleClear} disabled={isLoading} title={isLoading ? "Wait for the reply to finish" : undefined}>
              <Trash2 className="size-4" aria-hidden="true" />Clear
            </Button>
          </>
        ) : null
      }
      intro={hydrated && savedChat.storageError ? <p role="alert" className="text-sm text-destructive">{savedChat.storageError}</p> : null}
    >
      {visibleMessages.length > 0 || error
        ? [
            ...visibleMessages.map((msg) => (
              <article key={msg.id} aria-label={msg.role === "user" ? "Your message" : "AI reply"} className={msg.role === "user" ? "ml-auto max-w-[85%] min-w-0 rounded-xl bg-muted px-4 py-3" : "min-w-0 rounded-xl border bg-card"}>
                {msg.role === "user" ? (
                  <div className="whitespace-pre-wrap wrap-anywhere text-sm">{msg.content}</div>
                ) : (
                  <>
                    <div className="whitespace-pre-wrap wrap-anywhere p-4 text-sm leading-6">{msg.content}</div>
                    <div className="flex justify-end gap-1 border-t px-2 py-1">
                      <Button variant="ghost" size="sm" className="gap-1.5" aria-label="Copy AI reply" onClick={() => handleCopy(msg.content)}>
                        <Copy className="size-4" aria-hidden="true" />Copy
                      </Button>
                    </div>
                  </>
                )}
              </article>
            )),
            ...(error
              ? [
                  <div key="error" role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                    <p className="min-w-0 wrap-anywhere">{error}</p>
                    <Button variant="outline" size="sm" disabled={isLoading || !retry} title={!retry ? "Nothing to retry" : undefined} onClick={() => retry && handleSend(retry)}>
                      <RotateCcw className="size-4" aria-hidden="true" />Retry
                    </Button>
                  </div>,
                ]
              : []),
          ]
        : null}
    </AiTool>
  );
}
