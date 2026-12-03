"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUp, Play, Square, Download, Upload, CheckCircle2, AlertTriangle, Loader2, PackageCheck, X, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { validateWorkflow, type Workflow, type Artifact, type StepReport } from "./model";
import { inferKind, safeName } from "./runner";

export function bytes(value: number) { if (value < 1000) return `${value} B`; const unit = value < 1_000_000 ? "KB" : "MB", divisor = unit === "KB" ? 1000 : 1_000_000; return `${Math.floor(value / divisor * 100) / 100} ${unit}`; }
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob), anchor = document.createElement("a"); anchor.href = url; anchor.download = safeName(name); document.body.append(anchor); anchor.click();
  setTimeout(() => { URL.revokeObjectURL(url); anchor.remove(); }, 1000);
}

/** The run area shared by ready-made run pages, saved Flows and the builder drawer. Files never leave the browser. */
export function FlowRunner({ workflow }: { workflow: Workflow }) {
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const [results, setResults] = useState<Artifact[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [reports, setReports] = useState<StepReport[]>([]);
  const [percent, setPercent] = useState(0);
  const [phase, setPhase] = useState<"idle" | "running" | "canceling" | "success" | "error" | "canceled">("idle");
  const [error, setError] = useState("");
  const [duration, setDuration] = useState(0);
  const [packaging, setPackaging] = useState(false);
  const [packagingPercent, setPackagingPercent] = useState(0);
  const lock = useRef(false), controller = useRef<AbortController | null>(null), uploadRef = useRef<HTMLInputElement>(null);
  const busy = phase === "running" || phase === "canceling" || packaging;
  const validation = useMemo(() => validateWorkflow(workflow), [workflow]);
  const canPaste = ["text", "json", "csv"].includes(workflow.input);
  const inputBytes = files.reduce((total, file) => total + file.size, 0) + (canPaste ? new Blob([text]).size : 0);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const urls = Object.fromEntries(results.filter((asset) => asset.kind === "image").map((asset) => [asset.id, URL.createObjectURL(asset.blob)]));
    queueMicrotask(() => setPreviewUrls(urls)); return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [results]);

  const addFiles = (incoming: File[]) => {
    if (busy) return;
    const next = [...files, ...incoming];
    if (next.length > 30 || next.reduce((sum, file) => sum + file.size, 0) > 100_000_000) { toast.error("Use no more than 30 files totaling 100 MB."); return; }
    setFiles(next); setResults([]); setError(""); setPhase("idle");
  };
  const run = async () => {
    if (lock.current || !validation.workflow) return;
    lock.current = true; const abort = new AbortController(); controller.current = abort;
    setPhase("running"); setError(""); setReports([]); setResults([]); setPercent(0);
    const started = performance.now();
    const timeout = setTimeout(() => abort.abort(new DOMException("Processing exceeded five minutes. Use a smaller batch.", "TimeoutError")), 5 * 60_000);
    try {
      const inputs = [...files];
      if (canPaste && text) inputs.push(new File([text], `pasted-input.${workflow.input === "json" ? "json" : workflow.input === "csv" ? "csv" : "txt"}`, { type: workflow.input === "json" ? "application/json" : workflow.input === "csv" ? "text/csv" : "text/plain" }));
      const { runWorkflow } = await import("./runner");
      const output = await runWorkflow(workflow, inputs, abort.signal, (report, value) => {
        setReports((previous) => { const index = previous.findIndex((item) => item.id === report.id); return index < 0 ? [...previous, report] : previous.map((item) => item.id === report.id ? report : item); });
        setPercent(Math.min(100, Math.max(0, value)));
      });
      setResults(output); setPhase("success"); setPercent(100); toast.success("Flow complete. Your results are ready to download.");
    } catch (reason) {
      const timedOut = abort.signal.aborted && abort.signal.reason?.name === "TimeoutError";
      const message = timedOut ? abort.signal.reason.message : abort.signal.aborted ? "Canceled. Your files are still here for another run." : reason instanceof Error ? reason.message : "The Flow failed.";
      setError(message); setPhase(abort.signal.aborted && !timedOut ? "canceled" : "error"); if (!abort.signal.aborted || timedOut) toast.error(message);
    } finally { clearTimeout(timeout); setDuration(performance.now() - started); lock.current = false; controller.current = null; }
  };
  const downloadAll = async () => {
    if (lock.current) return;
    lock.current = true; setPackaging(true); setPackagingPercent(0);
    const abort = new AbortController(); controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 5 * 60_000);
    try {
      const { executeStep } = await import("./runner");
      const output = await executeStep(results, { id: "download-all", operation: "zip", options: { name: safeName(workflow.name) } }, abort.signal, (done, total) => setPackagingPercent(Math.floor(done / Math.max(1, total) * 100)));
      download(output[0].blob, output[0].name);
    } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Could not package files."); }
    finally { clearTimeout(timeout); controller.current = null; lock.current = false; setPackaging(false); setPhase("success"); }
  };

  return <div className="space-y-5">
    <section className="rounded-xl border bg-card p-5 sm:p-6" aria-label="Run Flow">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">Run this Flow</h2><p className="mt-1 text-sm text-muted-foreground">Up to 30 files, 100 MB total. A run is limited to five minutes.</p></div><span className="rounded-lg border px-3 py-1.5 text-[13px] text-muted-foreground">{files.length} files · {bytes(inputBytes)}</span></div>
      <div className={canPaste ? "grid gap-5 md:grid-cols-2" : ""}>
        <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); addFiles([...event.dataTransfer.files]); }} className="rounded-xl border-2 border-dashed bg-muted/20 p-6 text-center"><Upload className="mx-auto mb-3 size-7 text-primary" /><p className="font-medium">Drop your {workflow.input === "files" ? "files" : workflow.input.toUpperCase() + " files"} here</p><p className="mt-1 text-sm text-muted-foreground">Files stay on your device. Input order is preserved.</p><Button variant="outline" className="mt-4" disabled={busy} onClick={() => uploadRef.current?.click()}>Choose files</Button><input ref={uploadRef} type="file" multiple hidden onChange={(event) => { addFiles([...event.target.files ?? []]); event.target.value = ""; }} /></div>
        {canPaste && <label className="space-y-2 text-sm font-medium">Or paste {workflow.input.toUpperCase()}<Textarea className="min-h-44 font-mono text-sm" value={text} onChange={(event) => { setText(event.target.value); setResults([]); }} disabled={busy} placeholder={workflow.input === "json" ? '[{"name":"Ada","score":95}]' : workflow.input === "csv" ? "name,score\nAda,95" : "Your text stays in your browser..."} /></label>}
      </div>
      {!!files.length && <ol className="mt-4 divide-y rounded-xl border">{files.map((file, index) => <li key={`${index}-${file.name}`} className="flex items-center gap-3 px-3 py-2 text-sm"><span className="text-muted-foreground">{index + 1}</span><span className="min-w-0 flex-1 truncate">{file.name}</span><span className="text-[13px] text-muted-foreground">{inferKind(file).toUpperCase()} · {bytes(file.size)}</span><Button size="icon-sm" variant="ghost" aria-label={`Move input ${index + 1} up`} disabled={busy || !index} onClick={() => { const next = [...files]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; setFiles(next); }}><ArrowUp className="size-3.5" /></Button><Button size="icon-sm" variant="ghost" aria-label={`Remove ${file.name}`} disabled={busy} onClick={() => setFiles((previous) => previous.filter((_, item) => item !== index))}><X className="size-3.5" /></Button></li>)}</ol>}
      <div className="mt-5 flex flex-wrap items-center gap-3"><Button className="h-11 px-6" disabled={busy || !validation.workflow || (!files.length && !(canPaste && text))} onClick={run}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}{busy ? "Processing locally..." : "Run workflow"}</Button>{busy && <Button className="h-11" variant="outline" disabled={phase === "canceling"} onClick={() => { setPhase("canceling"); controller.current?.abort(); }}><Square className="size-4" />{phase === "canceling" ? "Canceling..." : "Cancel"}</Button>}<Button variant="ghost" disabled={busy} onClick={() => { setFiles([]); setText(""); setResults([]); setReports([]); setError(""); setPhase("idle"); }}><RotateCcw className="size-4" />Clear</Button></div>
      {!validation.workflow && <div role="alert" className="mt-4 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">{validation.errors.slice(0, 3).join(" ")}</div>}
      {(busy || reports.length > 0) && <div className="mt-5"><div role="progressbar" aria-label="Flow progress" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} /></div><p role="status" className="mt-2 text-sm text-muted-foreground">{phase === "success" ? `Complete in ${(duration / 1000).toFixed(1)} seconds` : phase === "canceling" ? "Cancel requested. Some browser encodes finish before cancellation takes effect." : `${Math.floor(percent)}% · ${phase}`}</p></div>}
      {!!reports.length && <div className="mt-4 space-y-2">{reports.map((report) => <div key={report.id} className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm">{report.state === "success" ? <CheckCircle2 className="size-4 text-primary" /> : report.state === "error" ? <AlertTriangle className="size-4 text-destructive" /> : <Loader2 className="size-4 animate-spin text-primary" />}<strong>{report.name}</strong><span className="text-muted-foreground">{report.inputCount} input{report.inputCount !== 1 ? "s" : ""}{report.outputCount !== undefined ? ` → ${report.outputCount} outputs · ${bytes(report.bytes ?? 0)}` : ""}</span>{report.error && <span className="text-destructive">{report.error}</span>}</div>)}</div>}
      {error && <div role="alert" className={`mt-4 rounded-xl border p-4 text-sm leading-6 ${phase === "canceled" ? "bg-muted/30" : "border-destructive/30 bg-destructive/5 text-destructive"}`}>{error}<p className="mt-1 text-[13px]">Your original files are still here. Adjust the Flow and run again without re-uploading.</p></div>}
      {reports.filter((report) => report.state === "success" && report.targetBytes).map((report) => <p key={`${report.id}-target`} className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-primary">Verified at the compression step: every image below {(report.targetBytes ?? 0) / 1000} KB. Largest image: {(report.largestOutputBytes ?? 0).toLocaleString("en-US")} bytes.</p>)}
    </section>

    {!!results.length && <section className="rounded-xl border bg-card p-5 sm:p-6" aria-label="Workflow outputs">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-semibold">Your finished outputs</h2><p className="mt-1 text-sm text-muted-foreground">{results.length} download{results.length !== 1 ? "s" : ""} · {bytes(results.reduce((sum, asset) => sum + asset.blob.size, 0))} · Inspect results before sharing.</p></div>
        {results.length > 1 && <Button disabled={busy} onClick={downloadAll}>{packaging ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}{packaging ? `Packaging ${packagingPercent}%...` : "Download all as ZIP"}</Button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{results.map((asset) => <article key={asset.id} className="flex items-center gap-3 rounded-xl border bg-background p-4">
        {previewUrls[asset.id] ? <Image unoptimized src={previewUrls[asset.id]} width={64} height={64} alt={`Preview of ${asset.name}`} className="size-16 rounded-lg border object-contain" /> : <PackageCheck className="size-8 shrink-0 text-primary" />}
        <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-semibold" title={asset.name}>{asset.name}</h3><p className="mt-1 text-[13px] text-muted-foreground">{bytes(asset.blob.size)} · {asset.blob.size.toLocaleString("en-US")} bytes{asset.width ? ` · ${asset.width} × ${asset.height}` : ""}</p>
          {asset.targetBytes && <p className="mt-1 text-[13px] font-semibold text-primary">Verified below {asset.targetBytes / 1000} KB</p>}
          <Button className="mt-2" variant="outline" size="sm" disabled={packaging} onClick={() => download(asset.blob, asset.name)}><Download className="size-3.5" />Download</Button>
        </div>
      </article>)}</div>
    </section>}
  </div>;
}
