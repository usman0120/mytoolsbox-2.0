"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Trash2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { operationById, type Workflow } from "./model";
import { READY_MADE_FLOWS } from "./presets";
import { readSavedWorkflows, removeSavedWorkflow, type SavedWorkflow } from "./storage";

const CATEGORIES = ["All", "PDF", "Images", "Data", "Text", "Files"];

export function StepChain({ flow }: { flow: Workflow }) {
  return <ol className="flex flex-wrap items-center gap-1.5" aria-label="Steps">{flow.steps.map((step, index) => <li key={step.id} className="flex items-center gap-1.5">
    {index > 0 && <ArrowRight aria-hidden className="size-3 text-muted-foreground" />}
    <span className="rounded-md bg-muted px-2 py-0.5 text-[13px]">{operationById(step.operation)?.name ?? "Unknown step"}</span>
  </li>)}</ol>;
}

/** Flows library: ready-made Flows and the visitor's own Flows (kept in this browser). */
export function FlowLibrary() {
  const [tab, setTab] = useState<"ready" | "mine">("ready");
  const [category, setCategory] = useState("All");
  const [saved, setSaved] = useState<SavedWorkflow[]>([]);
  const [storageError, setStorageError] = useState("");
  useEffect(() => { queueMicrotask(() => { try { setSaved(readSavedWorkflows()); } catch (reason) { setStorageError(reason instanceof Error ? reason.message : "Browser storage is unavailable."); } }); }, []);
  const items = tab === "ready" ? READY_MADE_FLOWS.map((flow) => ({ flow, href: `/flows/${flow.id}` })) : saved.map((item) => ({ flow: item.workflow, href: `/flows/my/${item.workflow.id}` }));
  const visible = items.filter(({ flow }) => category === "All" || flow.category === category);
  const tabClass = (active: boolean) => `h-9 rounded-lg px-4 text-sm font-medium ${active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground"}`;

  return <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-[32px] leading-tight font-bold md:text-[40px]">Flows</h1><p className="mt-2 max-w-xl text-lg text-muted-foreground">Chain steps into one job. Drop files once, get the finished result.</p></div>
      <Link href="/flows/new" className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 font-medium text-primary-foreground transition-opacity duration-150 hover:opacity-90"><Plus className="size-4" />Build a Flow</Link>
    </header>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div role="tablist" aria-label="Flow library" className="flex rounded-xl border p-1">
        <button role="tab" aria-selected={tab === "ready"} className={tabClass(tab === "ready")} onClick={() => setTab("ready")}>Ready-made ({READY_MADE_FLOWS.length})</button>
        <button role="tab" aria-selected={tab === "mine"} className={tabClass(tab === "mine")} onClick={() => setTab("mine")}>My Flows ({saved.length})</button>
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Category">{CATEGORIES.map((item) => <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)} className={`h-8 rounded-full border px-3 text-[13px] ${category === item ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{item}</button>)}</div>
    </div>
    {storageError && <div role="alert" className="mb-4 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">{storageError}</div>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map(({ flow, href }) => <article key={flow.id} className="flex flex-col rounded-xl border bg-card p-5 transition-colors hover:border-foreground/20">
      <p className="mb-2 text-[13px] font-medium text-muted-foreground">{flow.category} · {flow.steps.length} steps</p>
      <h2 className="text-base leading-snug font-semibold"><Link href={href} className="hover:underline">{flow.name}</Link></h2>
      <div className="mt-3 flex-1"><StepChain flow={flow} /></div>
      <div className="mt-4 flex items-center gap-2">
        <Link href={href} className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border text-sm font-medium hover:bg-muted">Use<ArrowRight className="size-3.5" /></Link>
        {tab === "mine" && <>
          <Link href={`/flows/edit/${flow.id}`} className="inline-flex h-9 items-center rounded-lg border px-3 text-sm hover:bg-muted">Edit</Link>
          <Button aria-label={`Delete ${flow.name}`} size="icon" variant="ghost" onClick={() => { if (confirm("Delete this saved Flow? Your files are not stored and are unaffected.")) { try { setSaved(removeSavedWorkflow(flow.id)); } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Could not delete the Flow."); } } }}><Trash2 className="size-4" /></Button>
        </>}
      </div>
    </article>)}</div>
    {!visible.length && <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">{tab === "mine" ? <>You have no saved Flows yet. <Link href="/flows/new" className="underline">Build one</Link> and save it on this device.</> : "No Flows in this category."}</div>}
    <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-success" />Everything runs in your browser. Files are never uploaded.</p>
  </div>;
}
