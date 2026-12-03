"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Play, Save, Download, Upload, Trash2, Copy, CheckCircle2, AlertTriangle, ShieldCheck, FileInput, PackageCheck, Settings2, X, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { OPERATIONS, ASSET_KINDS, operationById, newStep, validateWorkflow, type Workflow, type InputKind } from "./model";
import { BUILDER_TEMPLATES, READY_MADE_FLOWS } from "./presets";
import { saveWorkflow, importWorkflow } from "./storage";
import { safeName } from "./runner";
import { FlowRunner, download } from "./flow-runner";

export const BLANK_FLOW: Workflow = { version: 1, id: "new-flow", name: "Untitled Flow", description: "", category: "Files", input: "pdf", steps: [] };
const copyFlow = (flow: Workflow): Workflow => ({ ...flow, steps: flow.steps.map((step) => ({ ...step, options: { ...step.options } })) });
const fresh = (flow: Workflow): Workflow => ({ ...copyFlow(flow), id: crypto.randomUUID(), steps: flow.steps.map((step) => ({ ...step, id: crypto.randomUUID(), options: { ...step.options } })) });
const kindLabel = (kinds: readonly string[]) => kinds.join(" / ");

/** Full-width Flow builder: top bar, compatible-step palette, pipeline and step settings. Run opens a side drawer. */
export function FlowBuilder({ initial, savedId: initialSavedId = null }: { initial: Workflow; savedId?: string | null }) {
  const [draft, setDraft] = useState<Workflow>(() => copyFlow(initial));
  const [savedId, setSavedId] = useState<string | null>(initialSavedId);
  const [selected, setSelected] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [operationFilter, setOperationFilter] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [draggedStep, setDraggedStep] = useState<number | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const validation = useMemo(() => validateWorkflow(draft), [draft]);
  const active = draft.steps[selected];
  const activeDefinition = active ? operationById(active.operation) : undefined;
  const outputKinds = validation.outputs.length ? validation.outputs : draft.input === "files" ? [...ASSET_KINDS] : [draft.input];
  // The step list always ends at the last valid step's output type; an invalid chain falls back to the starting input.
  const palette = OPERATIONS.filter((operation) => `${operation.name} ${operation.category}`.toLowerCase().includes(operationFilter.toLowerCase()))
    .map((operation) => ({ operation, compatible: outputKinds.every((kind) => operation.accepts.includes(kind)) }))
    .filter((item) => showAll || item.compatible);

  const edit = (update: Partial<Workflow>) => setDraft((previous) => ({ ...previous, ...update }));
  const load = (flow: Workflow, id: string | null = null) => { setDraft(id ? copyFlow(flow) : fresh(flow)); setSavedId(id); setSelected(0); };
  const moveStep = (from: number, to: number) => {
    if (to < 0 || to >= draft.steps.length || from === to) return;
    const steps = [...draft.steps], [step] = steps.splice(from, 1); steps.splice(to, 0, step); edit({ steps }); setSelected(to);
  };
  const updateOption = (key: string, value: string | number | boolean) => edit({ steps: draft.steps.map((step, index) => index === selected ? { ...step, options: { ...step.options, [key]: value } } : step) });
  const save = (asCopy = false) => {
    try {
      const flow = { ...draft, id: asCopy || !savedId ? crypto.randomUUID() : savedId };
      saveWorkflow(flow); setDraft(flow); setSavedId(flow.id); toast.success(asCopy ? "Saved as a new copy in My Flows." : "Saved to My Flows on this device.");
    } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Could not save the Flow."); }
  };

  return <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-foreground"><Link href="/flows" className="hover:text-foreground">Flows</Link> / <span className="text-foreground">{savedId ? "Edit Flow" : "New Flow"}</span></nav>
    <h1 className="sr-only">Flow builder</h1>
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
      <label className="min-w-[220px] flex-1 space-y-1.5 text-sm font-medium">Flow name<Input value={draft.name} onChange={(event) => edit({ name: event.target.value })} maxLength={100} /></label>
      <label className="space-y-1.5 text-sm font-medium">Start from…
        <select aria-label="Start from a template" value="" onChange={(event) => { const id = event.target.value; const flow = [...BUILDER_TEMPLATES, ...READY_MADE_FLOWS].find((item) => item.id === id); if (flow) load(flow); }} className="h-8 w-full rounded-lg border bg-background px-2 text-sm">
          <option value="">Choose a template</option>
          <optgroup label="Ready-made">{READY_MADE_FLOWS.map((flow) => <option key={flow.id} value={flow.id}>{flow.name}</option>)}</optgroup>
          <optgroup label="Templates">{BUILDER_TEMPLATES.map((flow) => <option key={flow.id} value={flow.id}>{flow.name}</option>)}</optgroup>
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => load(BLANK_FLOW)}><Plus className="size-4" />Blank</Button>
        <Button variant="outline" onClick={() => importRef.current?.click()}><Upload className="size-4" />Import</Button>
        <Button variant="outline" disabled={!validation.workflow} onClick={() => download(new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }), `${safeName(draft.name)}.flow.json`)}><Download className="size-4" />Export</Button>
        <Button variant="outline" disabled={!validation.workflow} onClick={() => save()}><Save className="size-4" />{savedId ? "Update" : "Save"}</Button>
        {savedId && <Button variant="outline" disabled={!validation.workflow} onClick={() => save(true)}><Copy className="size-4" />Save copy</Button>}
        <Button disabled={!validation.workflow} onClick={() => setDrawer(true)}><Play className="size-4" />Run</Button>
      </div>
      <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={async (event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; try { if (file.size > 100000) throw new Error("Flow files must be below 100 KB."); load(importWorkflow(await file.text())); toast.success("Flow imported. Save it to keep it on this device."); } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Invalid Flow file."); } }} />
    </div>

    <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)_320px]">
      <aside className="rounded-xl border bg-card p-4" aria-label="Step palette">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold"><Plus className="size-4 text-primary" />Add a step</h2>
        <p className="mb-3 text-sm text-muted-foreground">Steps that fit the current result ({kindLabel(outputKinds)}).</p>
        <Input aria-label="Search steps" placeholder="Search steps..." value={operationFilter} onChange={(event) => setOperationFilter(event.target.value)} className="mb-3" />
        <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={showAll} onChange={(event) => setShowAll(event.target.checked)} />Show all steps</label>
        <div className="max-h-[620px] space-y-1 overflow-y-auto pr-1">{palette.map(({ operation, compatible }) => <button type="button" key={operation.id} disabled={draft.steps.length >= 16} onClick={() => { edit({ steps: [...draft.steps, newStep(operation.id)] }); setSelected(draft.steps.length); }} className="w-full rounded-lg border border-transparent p-3 text-left transition-colors hover:border-primary/30 hover:bg-primary/5 disabled:opacity-40"><span className="flex items-center justify-between gap-2 text-sm font-semibold">{operation.name}<Plus className="size-3.5 shrink-0" /></span><span className="mt-1 block text-[13px] text-muted-foreground">{operation.category} · {compatible ? `${kindLabel(operation.accepts)} → ${operation.output === "same" ? "same type" : operation.output === "manifest" ? "manifest" : operation.output}` : "Needs a different input type"}</span></button>)}
          {!palette.length && <p className="py-4 text-sm text-muted-foreground">No compatible steps match. Turn on Show all steps.</p>}</div>
      </aside>

      <div className="min-w-0 space-y-5">
        <div className="rounded-xl border bg-card p-4"><div className="grid gap-4 sm:grid-cols-[1fr_180px]"><label className="space-y-1.5 text-sm font-medium">Description<Textarea value={draft.description} onChange={(event) => edit({ description: event.target.value })} maxLength={800} className="min-h-16" /></label><label className="space-y-1.5 text-sm font-medium">Starting input<select value={draft.input} onChange={(event) => edit({ input: event.target.value as InputKind })} className="h-8 w-full rounded-lg border bg-background px-2 text-sm">{["pdf", "image", "text", "json", "csv", "files"].map((kind) => <option key={kind} value={kind}>{kind === "files" ? "Any files" : kind.toUpperCase()}</option>)}</select></label></div></div>
        <div className="rounded-xl border bg-card p-4"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">Pipeline</h2><span className="text-[13px] text-muted-foreground">{draft.steps.length} / 16 steps</span></div>
          <div className="mb-3 flex items-center gap-3 rounded-lg border bg-background p-3 text-sm"><FileInput className="size-5 text-primary" /><span>{draft.input.toUpperCase()} input</span></div>
          {draft.steps.map((step, index) => { const definition = operationById(step.operation); return <div key={step.id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (draggedStep !== null) moveStep(draggedStep, index); setDraggedStep(null); }}><ArrowDown className="mx-auto my-2 size-4 text-primary/60" /><div draggable onDragStart={() => setDraggedStep(index)} onDragEnd={() => setDraggedStep(null)} className={`flex items-center gap-3 rounded-lg border p-3 ${selected === index ? "border-primary/50 bg-primary/10" : "bg-background"}`}>
            <GripVertical className="hidden size-4 shrink-0 cursor-grab text-muted-foreground sm:block" /><button type="button" className="min-w-0 flex-1 text-left" onClick={() => setSelected(index)}><span className="text-[13px] text-primary">Step {index + 1}</span><span className="block text-sm font-semibold">{definition?.name ?? "Unknown step"}</span><span className="block text-[13px] text-muted-foreground">{definition?.accepts.join(" / ")} → {definition?.output}</span></button>
            <div className="flex shrink-0 gap-0.5"><Button variant="ghost" size="icon-sm" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => moveStep(index, index - 1)}><ArrowUp className="size-3.5" /></Button><Button variant="ghost" size="icon-sm" aria-label={`Move step ${index + 1} down`} disabled={index === draft.steps.length - 1} onClick={() => moveStep(index, index + 1)}><ArrowDown className="size-3.5" /></Button><Button variant="ghost" size="icon-sm" aria-label={`Delete step ${index + 1}`} onClick={() => { edit({ steps: draft.steps.filter((_, item) => item !== index) }); setSelected(Math.max(0, Math.min(selected, draft.steps.length - 2))); }}><Trash2 className="size-3.5" /></Button></div>
          </div></div>; })}
          {!draft.steps.length && <div className="py-8 text-center text-sm text-muted-foreground">Add your first step from the palette.</div>}
          <ArrowDown className="mx-auto my-3 size-4 text-primary/60" /><div className="flex items-center gap-3 rounded-lg border bg-background p-3 text-sm"><PackageCheck className="size-5 text-primary" /><span>{validation.outputs.join(" + ").toUpperCase() || "Final"} output</span></div>
          {validation.errors.length ? <div role="alert" className="mt-4 space-y-1 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm"><AlertTriangle className="mb-1 size-4" />{validation.errors.slice(0, 5).map((message, index) => <p key={index}>{message}</p>)}</div> : <p className="mt-4 flex items-center gap-2 text-sm text-primary"><CheckCircle2 className="size-4" />Steps and settings are valid.</p>}
        </div>
      </div>

      <aside className="space-y-5" aria-label="Step settings"><div className="rounded-xl border bg-card p-4"><h2 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Settings2 className="size-4 text-primary" />Step settings</h2>{activeDefinition ? <><p className="mb-4 text-sm text-muted-foreground">{activeDefinition.description}</p><div className="space-y-4">{activeDefinition.fields.map((field) => <label key={field.key} className="block space-y-1.5 text-sm font-medium">{field.type === "boolean" ? <span className="flex items-start gap-2"><input type="checkbox" checked={!!active.options[field.key]} onChange={(event) => updateOption(field.key, event.target.checked)} className="mt-0.5" />{field.label}</span> : <><span>{field.label}</span>{field.type === "select" ? <select className="h-9 w-full rounded-lg border bg-background px-2" value={String(active.options[field.key])} onChange={(event) => updateOption(field.key, event.target.value)}>{field.choices?.map((choice) => <option key={choice} value={choice}>{choice === "jpeg" ? "JPEG" : choice === "webp" ? "WebP" : choice === "png" ? "PNG" : choice}</option>)}</select> : <Input type={field.type === "number" ? "number" : "text"} value={String(active.options[field.key] ?? "")} min={field.min} max={field.max} step={field.type === "number" && Number(field.value) < 1 ? 0.05 : 1} onChange={(event) => updateOption(field.key, field.type === "number" ? Number(event.target.value) : event.target.value)} />}{field.help && <span className="block text-[13px] font-normal text-muted-foreground">{field.help}</span>}</>}</label>)}</div>{!activeDefinition.fields.length && <p className="text-sm text-muted-foreground">This step has no settings.</p>}</> : <p className="text-sm text-muted-foreground">Select a step to change its settings.</p>}</div>
        <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground"><ShieldCheck className="mb-2 size-5 text-primary" /><strong className="text-foreground">Local by design.</strong><p className="mt-1">Flows save on this device. Files and in-between results stay in browser memory and are never uploaded.</p></div>
      </aside>
    </div>

    {drawer && <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label="Run Flow">
      <div className="h-full w-full max-w-[720px] overflow-y-auto border-l bg-background p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{draft.name}</h2><Button variant="ghost" size="icon" aria-label="Close run panel" onClick={() => setDrawer(false)}><X className="size-4" /></Button></div>
        <FlowRunner workflow={draft} />
      </div>
    </div>}
  </div>;
}
