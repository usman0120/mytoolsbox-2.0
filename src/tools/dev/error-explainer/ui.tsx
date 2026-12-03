"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AiTool } from "@/components/templates/ai-tool";
import { explainError, type ErrorExplainerOutput } from "@/lib/ai/services/error-explainer";
import { useAiQuota } from "@/lib/ai/use-ai-quota";
import { cn } from "@/lib/utils";
import { AnswerCard } from "@/components/templates/answer-card";

interface ErrorRule {
  pattern: RegExp;
  summary: string;
  cause: string;
  solution: string;
  codeExample: string;
  severity: "low" | "medium" | "high" | "critical";
  relatedErrors: string[];
}

const ERROR_RULES: ErrorRule[] = [
  {
    pattern: /cannot read propert|is not a function|undefined is not an object/i,
    summary: "Cannot read property or invoke function on undefined/null",
    cause: "Code attempted to access an object property or invoke a method on a variable that evaluated to `undefined` or `null` (usually asynchronous data not yet loaded).",
    solution: "1. Add optional chaining (`?.`) when accessing nested properties.\n2. Provide default fallback values with nullish coalescing (`?? []`).\n3. Ensure parent data has finished loading before rendering.",
    codeExample: "// Before (Crashes if user or posts is undefined)\nconst list = user.posts.map(p => p.title);\n\n// After (Safe with optional chaining & default)\nconst list = user?.posts?.map(p => p.title) ?? [];",
    severity: "high",
    relatedErrors: ["TypeError: Cannot read properties of null", "TypeError: obj.map is not a function"],
  },
  {
    pattern: /hydration failed|initial ui does not match/i,
    summary: "Next.js / React SSR Hydration Mismatch",
    cause: "The HTML rendered on the server differs from the initial HTML rendered in the client browser during hydration. Common culprits include `window.innerWidth`, `localStorage`, `Date.now()`, or invalid HTML nesting (e.g. `<p>` inside `<p>`).",
    solution: "1. Defer client-only values until after mount using a `useEffect` or `useSyncExternalStore`.\n2. Ensure HTML tags are valid (e.g. no `<div>` inside `<p>`).\n3. Add `suppressHydrationWarning` on timestamp elements if minor differences are acceptable.",
    codeExample: "// Before (Server generates different timestamp than browser)\nreturn <span>{new Date().toLocaleTimeString()}</span>;\n\n// After (Guaranteed mounted client render)\nconst [mounted, setMounted] = useState(false);\nuseEffect(() => setMounted(true), []);\nif (!mounted) return null;\nreturn <span>{new Date().toLocaleTimeString()}</span>;",
    severity: "medium",
    relatedErrors: ["Warning: Text content did not match", "Hydration overlay error"],
  },
  {
    pattern: /modulenotfounderror|cannot find module/i,
    summary: "Missing Dependency / Module Not Found",
    cause: "The Node.js or Python runtime cannot resolve the specified package import path. The library has not been installed in `node_modules` or `site-packages`, or the import relative path has a typo.",
    solution: "1. Run your package manager install command (`npm install <package>` or `pip install <package>`).\n2. Verify the relative file path and casing (Linux is case-sensitive).\n3. Check `tsconfig.json` paths or `PYTHONPATH`.",
    codeExample: "# Terminal command to resolve:\nnpm install <missing-package>\n# or for Python:\npip install <missing-package>",
    severity: "high",
    relatedErrors: ["ModuleNotFoundError: No module named", "ERR_MODULE_NOT_FOUND"],
  },
  {
    pattern: /cors|access-control-allow-origin/i,
    summary: "Cross-Origin Resource Sharing (CORS) Block",
    cause: "The browser's security model prevented an AJAX/fetch request to an external origin because the server response did not include the `Access-Control-Allow-Origin` header.",
    solution: "1. Configure CORS middleware on the server (e.g. `cors()` in Express, `CORSMiddleware` in FastAPI).\n2. For Next.js, proxy the request through a server-side API Route / Route Handler (`src/app/api/...`).\n3. Note: CORS is a browser-only restriction; requests will work via cURL or Postman.",
    codeExample: "// Express.js Server Fix:\nimport cors from 'cors';\napp.use(cors({ origin: 'https://yourfrontend.com' }));",
    severity: "medium",
    relatedErrors: ["NetworkError when attempting to fetch resource", "Preflight response is not successful"],
  },
  {
    pattern: /maximum update depth exceeded|too many re-renders/i,
    summary: "Infinite Re-render Loop (React)",
    cause: "A component state setter function (`setState`) is being invoked directly during render instead of inside an event callback or `useEffect` hook with dependency safeguards.",
    solution: "1. Pass a function reference to `onClick={() => handleClick()}` rather than invoking `onClick={handleClick()}`.\n2. Ensure `useEffect` dependencies do not include state variables that get mutated inside the effect.",
    codeExample: "// Before (Triggers setState immediately during render)\n<button onClick={setCount(count + 1)}>Click</button>\n\n// After (Function reference callback)\n<button onClick={() => setCount(count + 1)}>Click</button>",
    severity: "critical",
    relatedErrors: ["Error: Too many re-renders", "RangeError: Maximum call stack size exceeded"],
  },
  {
    pattern: /econnrefused/i,
    summary: "Connection Refused (ECONNREFUSED)",
    cause: "The client attempted to connect to a TCP host and port (e.g. PostgreSQL, Redis, or localhost API), but nothing is listening on that port or the server process crashed.",
    solution: "1. Verify the target service is running (e.g. `docker ps` or `pg_isready`).\n2. Check host and port parameters (e.g. use `127.0.0.1` instead of `localhost` in Node 18+).\n3. Check for firewall blocks.",
    codeExample: "# Terminal verification:\ndocker ps\n# Test connection:\ncurl http://localhost:5432",
    severity: "high",
    relatedErrors: ["connect ECONNREFUSED 127.0.0.1:3000", "Redis connection lost"],
  },
];

function ruleBasedErrorExplain(errorText: string): ErrorExplainerOutput {
  for (const rule of ERROR_RULES) {
    if (rule.pattern.test(errorText)) {
      return {
        summary: rule.summary,
        cause: rule.cause,
        solution: rule.solution,
        codeExample: rule.codeExample,
        severity: rule.severity,
        relatedErrors: rule.relatedErrors,
      };
    }
  }

  return {
    summary: "Runtime Error Analysis",
    cause: "The error indicates an unexpected exception or unmet precondition during execution.",
    solution: "1. Inspect the stack trace top frame to find the exact file and line number.\n2. Wrap the failing call in a try/catch block and inspect the variable state with `console.log` or a debugger.\n3. Verify function arguments and types.",
    severity: "medium",
    relatedErrors: ["Unhandled Runtime Exception", "Process exited with code 1"],
  };
}

const EXAMPLES = [
  "TypeError: Cannot read properties of undefined (reading 'map')",
  "Error: Hydration failed because the initial UI does not match what was rendered on the server",
  "Error: Cannot find module 'axios'",
  "Access to fetch has been blocked by CORS policy",
  "connect ECONNREFUSED 127.0.0.1:5432",
];

const SEVERITY: Record<ErrorExplainerOutput["severity"], string> = {
  low: "text-info",
  medium: "text-warning",
  high: "text-warning",
  critical: "text-destructive",
};

interface Entry {
  id: string;
  error: string;
  result: ErrorExplainerOutput;
  offline: boolean;
}

const asText = (e: Entry) =>
  [`Error: ${e.error}`, `${e.result.summary} (${e.result.severity} severity)`, `Cause:\n${e.result.cause}`, `Fix:\n${e.result.solution}`, e.result.codeExample ? `Example:\n${e.result.codeExample}` : ""]
    .filter(Boolean)
    .join("\n\n");

/** Error explainer: cause, fix and a code example for a pasted error. Falls back to built-in rules offline. */
export function AIErrorExplainerEngine() {
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("");
  const [context, setContext] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const { refresh } = useAiQuota();

  const run = async () => {
    const error = input.trim();
    if (!error) return;
    setBusy(true);
    try {
      let entry: Entry;
      try {
        const result = await explainError({ error, language: language || undefined, context: context || undefined });
        entry = { id: `${Date.now()}`, error, result, offline: false };
        await refresh();
      } catch {
        entry = { id: `${Date.now()}`, error, result: ruleBasedErrorExplain(error), offline: true };
        toast.info("AI is unavailable, so this used built-in rules.");
      }
      setEntries((p) => [...p, entry]);
      setInput("");
    } finally {
      setBusy(false);
    }
  };

  const small = "h-8 w-40 rounded-md border bg-background px-2 text-[13px]";

  return (
    <AiTool
      examples={EXAMPLES}
      input={input}
      onInput={setInput}
      onSubmit={run}
      busy={busy}
      busyLabel="Analyzing"
      placeholder="Paste an error message or stack trace"
      extras={
        <>
          <input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Language or framework" aria-label="Language or framework" className={small} />
          <input value={context} onChange={(e) => setContext(e.target.value)} placeholder="What you were doing" aria-label="What you were doing" className={cn(small, "hidden sm:block")} />
        </>
      }
    >
      {entries.length
        ? entries.map((e) => (
            <AnswerCard
              key={e.id}
              title={e.result.summary}
              meta={
                <>
                  <span className={cn("font-medium capitalize", SEVERITY[e.result.severity])}>{e.result.severity} severity</span>
                  {e.offline ? " · built-in rules" : ""}
                </>
              }
              copyText={asText(e)}
              filename="error-explanation.txt"
            >
              <div className="space-y-4 text-sm leading-relaxed">
                <p className="break-words font-mono text-[13px] text-muted-foreground">{e.error}</p>
                <div>
                  <p className="mb-1 font-semibold">Why it happens</p>
                  <p className="whitespace-pre-wrap">{e.result.cause}</p>
                </div>
                <div>
                  <p className="mb-1 font-semibold">How to fix it</p>
                  <p className="whitespace-pre-wrap">{e.result.solution}</p>
                </div>
                {e.result.codeExample && <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-3 font-mono text-[13px]">{e.result.codeExample}</pre>}
                {e.result.relatedErrors && e.result.relatedErrors.length > 0 && (
                  <div>
                    <p className="mb-1 font-semibold">Related errors</p>
                    <ul className="space-y-1 font-mono text-[13px] text-muted-foreground">
                      {e.result.relatedErrors.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </AnswerCard>
          ))
        : null}
    </AiTool>
  );
}
