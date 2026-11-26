"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight, ArrowUp, Check, Download, Inbox, Loader2, Plus, RotateCcw, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useShell } from "@/components/shell/shell-store";
import { useToolContext } from "@/components/tools/tool-context";
import { addToTray } from "@/runtime/file-store";
import { acceptsFile, portTypeOf } from "@/runtime/ports";
import { cn } from "@/lib/utils";

export interface FileResult {
  name: string;
  blob: Blob;
}

interface Entry {
  id: string;
  file: File;
  thumb?: string;
  info?: string;
}

export interface FileToolProps {
  /** What the tool takes, e.g. { one: "PDF", many: "PDFs" }. */
  noun: { one: string; many: string };
  accept: string;
  multiple?: boolean;
  maxBytes?: number;
  /** A small built-in file so people can try the tool without one of their own. */
  sample?: () => Promise<File>;
  thumbnail?: (file: File) => Promise<string | undefined>;
  /** One short fact shown under the file name, e.g. "12 pages". */
  describe?: (file: File) => Promise<string | undefined>;
  /** The tool's options, shown in the settings panel once files are in. */
  settings?: ReactNode;
  /** Primary button, e.g. (n) => `Compress ${n} PDFs`. */
  actionLabel: (count: number) => string;
  run: (files: File[], progress: (message: string) => void) => Promise<FileResult[]>;
  /** Shows the size change on the Done card (on for compressors). */
  showSavings?: boolean;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`;
  return `${(n / 1024 ** 2).toFixed(1)} MB`;
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * File tool template (finalization section 6): Start → Working → Done.
 * Start is one big button; settings appear only once files are in; the result card leads with Download.
 */
export function FileTool(props: FileToolProps) {
  const { noun, accept, multiple = false, maxBytes = 200 * 1024 ** 2, sample, thumbnail, describe, settings, actionLabel, run, showSavings } = props;
  const ctx = useToolContext();
  const setTray = useShell((s) => s.setTray);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState("");
  const [results, setResults] = useState<FileResult[] | null>(null);
  const [inputSize, setInputSize] = useState(0);
  const [kept, setKept] = useState(false);

  useEffect(() => ctx?.ownResults(), [ctx]);

  const matches = useCallback(
    (f: File) =>
      accept.split(",").some((a) => {
        const t = a.trim().toLowerCase();
        return t === f.type || (t.endsWith("/*") && f.type.startsWith(t.slice(0, -1))) || (t.startsWith(".") && f.name.toLowerCase().endsWith(t));
      }),
    [accept],
  );

  const addFiles = useCallback(
    (list: File[]) => {
      const ok = list.filter((f) => {
        if (!matches(f)) return toast.error(`${f.name} isn't a ${noun.one}.`), false;
        if (f.size > maxBytes) return toast.error(`${f.name} is over ${formatBytes(maxBytes)}.`), false;
        return true;
      });
      if (!ok.length) return;
      const added = ok.map((file) => ({ id: uid(), file }));
      setResults(null);
      setKept(false);
      setEntries((prev) => (multiple ? [...prev, ...added] : added.slice(0, 1)));
      for (const e of multiple ? added : added.slice(0, 1)) {
        void Promise.all([thumbnail?.(e.file).catch(() => undefined), describe?.(e.file).catch(() => undefined)]).then(([thumb, info]) =>
          setEntries((prev) => prev.map((x) => (x.id === e.id ? { ...x, thumb, info } : x))),
        );
      }
    },
    [describe, matches, maxBytes, multiple, noun.one, thumbnail],
  );

  const move = (i: number, d: -1 | 1) =>
    setEntries((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const start = async () => {
    if (!entries.length || running) return;
    setRunning(true);
    setProgress("");
    try {
      const files = entries.map((e) => e.file);
      const out = await run(files, setProgress);
      setInputSize(files.reduce((s, f) => s + f.size, 0));
      setResults(out);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setRunning(false);
      setProgress("");
    }
  };

  const reset = () => {
    entries.forEach((e) => e.thumb?.startsWith("blob:") && URL.revokeObjectURL(e.thumb));
    setEntries([]);
    setResults(null);
    setKept(false);
  };

  const keep = async () => {
    if (!results) return [];
    const items = await Promise.all(results.map((r) => addToTray(r.blob, { origin: ctx?.toolId ?? "tool", kind: "result", name: r.name })));
    setKept(true);
    return items;
  };

  const hidden = (
    <input
      ref={input}
      id={inputId}
      type="file"
      accept={accept}
      multiple={multiple}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        addFiles([...(e.target.files ?? [])]);
        e.target.value = "";
      }}
    />
  );

  // ── Done ───────────────────────────────────────────────────────────────────
  if (results) {
    const outSize = results.reduce((s, r) => s + r.blob.size, 0);
    const saved = inputSize > 0 ? Math.round((1 - outSize / inputSize) * 100) : 0;
    const type = results[0] ? portTypeOf(results[0].blob.type, results[0].name) : null;
    const nextTools = type && ctx ? ctx.next.filter((t) => t.id !== ctx.toolId && acceptsFile(t, type)).slice(0, 6) : [];
    const rail = ctx && (ctx.siblings.length > 0 || ctx.flows.length > 0);
    return (
      <div className={cn("grid gap-6", rail && "lg:grid-cols-[minmax(0,1fr)_300px]")}>
        {hidden}
        <section className="rounded-xl border bg-card p-5 md:p-6" aria-live="polite">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="flex size-6 items-center justify-center rounded-full bg-lime text-lime-foreground">
              <Check className="size-3.5" strokeWidth={3} />
            </span>
            Done
          </p>
          {showSavings && inputSize > 0 ? (
            <p className="animate-in fade-in-0 zoom-in-95 mt-3 text-3xl font-bold tabular duration-500 md:text-4xl">
              {saved > 0 ? `−${saved}%` : "No smaller"}
              <span className="ml-3 text-base font-normal text-muted-foreground">
                {formatBytes(inputSize)} → {formatBytes(outSize)}
              </span>
            </p>
          ) : (
            <p className="mt-3 text-lg font-semibold">
              {results.length === 1 ? results[0].name : `${results.length} files`} · {formatBytes(outSize)}
            </p>
          )}
          {showSavings && saved <= 0 && (
            <p className="mt-2 text-sm text-muted-foreground">This file was already well optimized. Try a stronger level, or keep the original.</p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button size="lg" className="h-11 gap-2 px-5 text-base" onClick={() => results.forEach((r) => downloadBlob(r.blob, r.name))}>
              <Download className="size-4" /> {results.length > 1 ? `Download ${results.length} files` : "Download"}
            </Button>
            <Button size="lg" variant="outline" className="h-11 gap-2 px-4" onClick={() => void keep().then(() => toast.success("Kept in your Tray"))} disabled={kept}>
              <Inbox className="size-4" /> {kept ? "In your Tray" : "Keep in Tray"}
            </Button>
            <button type="button" onClick={reset} className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              <RotateCcw className="size-3.5" /> Start over
            </button>
          </div>

          {nextTools.length > 0 && (
            <div className="mt-6 border-t pt-4">
              <p className="mb-2 text-sm text-muted-foreground">Continue with…</p>
              <div className="flex flex-wrap gap-2">
                {nextTools.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={async () => {
                      const items = await keep();
                      const first = items.find(Boolean);
                      window.location.href = first ? `${t.url}?tray=${first.id}` : t.url;
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors duration-150 hover:border-foreground/30 hover:bg-muted"
                  >
                    {t.name} <ArrowRight className="size-3.5" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {rail && (
          <aside className="space-y-5 text-sm">
            {ctx.siblings.length > 0 && (
              <div>
                <p className="mb-2 font-semibold">More tools like this</p>
                <ul className="space-y-1">
                  {ctx.siblings.map((s) => (
                    <li key={s.url}>
                      <Link href={s.url} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {ctx.flows.length > 0 && (
              <div>
                <p className="mb-2 font-semibold">Flows that start here</p>
                <ul className="space-y-1">
                  {ctx.flows.map((f) => (
                    <li key={f.url}>
                      <Link href={f.url} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                        {f.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        )}
      </div>
    );
  }

  // ── Start ──────────────────────────────────────────────────────────────────
  if (!entries.length) {
    return (
      <section className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border bg-card px-4 py-10 text-center">
        {hidden}
        <Button size="lg" className="h-14 gap-2 px-8 text-base" onClick={() => input.current?.click()}>
          <Plus className="size-5" /> Select {multiple ? `${noun.one} files` : `a ${noun.one}`}
        </Button>
        <p className="mt-4 text-sm text-muted-foreground">
          or drop {multiple ? noun.many : `a ${noun.one}`} here
          {" · "}
          <button type="button" onClick={() => setTray(true)} className="underline underline-offset-4 hover:text-foreground">
            from Tray
          </button>
          {sample && (
            <>
              {" · "}
              <button
                type="button"
                onClick={() => void sample().then((f) => addFiles([f]), () => toast.error("Couldn't load the sample."))}
                className="underline underline-offset-4 hover:text-foreground"
              >
                try a sample
              </button>
            </>
          )}
        </p>
        <p className="mt-6 flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <ShieldCheck className="size-4 text-success" /> Files stay on this device. Nothing is uploaded.
        </p>
      </section>
    );
  }

  // ── Working ────────────────────────────────────────────────────────────────
  const label = actionLabel(entries.length);
  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-[minmax(0,1fr)_320px] lg:pb-0">
      {hidden}
      <section aria-label={`Your ${noun.many}`}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {entries.map((e, i) => (
            <li key={e.id} className="group relative flex flex-col rounded-xl border bg-card p-2">
              <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-md bg-muted">
                {e.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local preview
                  <img src={e.thumb} alt="" className="size-full object-contain" />
                ) : (
                  <span className="text-xs font-semibold text-muted-foreground uppercase">{e.file.name.split(".").pop()}</span>
                )}
              </div>
              <p className="mt-2 truncate text-sm font-medium" title={e.file.name}>
                {e.file.name}
              </p>
              <p className="text-[13px] text-muted-foreground">
                {formatBytes(e.file.size)}
                {e.info ? ` · ${e.info}` : ""}
              </p>
              <div className="absolute top-3 right-3 flex gap-1">
                {multiple && entries.length > 1 && (
                  <>
                    <Button size="icon-sm" variant="secondary" aria-label={`Move ${e.file.name} earlier`} disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp />
                    </Button>
                    <Button size="icon-sm" variant="secondary" aria-label={`Move ${e.file.name} later`} disabled={i === entries.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown />
                    </Button>
                  </>
                )}
                <Button size="icon-sm" variant="secondary" aria-label={`Remove ${e.file.name}`} onClick={() => setEntries((prev) => prev.filter((x) => x.id !== e.id))}>
                  <X />
                </Button>
              </div>
            </li>
          ))}
          {multiple && (
            <li>
              <button
                type="button"
                onClick={() => input.current?.click()}
                className="flex size-full min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm font-medium text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
              >
                <Plus className="size-5" /> Add files
              </button>
            </li>
          )}
        </ul>
        {!multiple && (
          <button type="button" onClick={() => input.current?.click()} className="mt-3 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
            Choose a different {noun.one}
          </button>
        )}
      </section>

      <aside className="lg:sticky lg:top-[calc(var(--shell-header-height)+3.75rem)] lg:self-start">
        <div className="flex flex-col rounded-xl border bg-card">
          {settings && <div className="space-y-4 p-4">{settings}</div>}
          <div
            className={cn(
              "fixed inset-x-0 bottom-[var(--shell-bottom-nav-height)] z-30 border-t bg-background/95 p-3 backdrop-blur",
              "lg:static lg:z-auto lg:border-t lg:bg-transparent lg:p-4 lg:backdrop-blur-none",
              !settings && "lg:border-t-0",
            )}
          >
            <Button size="lg" className="h-12 w-full gap-2 text-base" onClick={start} disabled={running}>
              {running ? <Loader2 className="size-5 animate-spin" /> : null}
              {running ? progress || "Working…" : <>{label} <ArrowRight className="size-4" /></>}
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
