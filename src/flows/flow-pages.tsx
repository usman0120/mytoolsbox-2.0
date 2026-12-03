"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Pencil } from "lucide-react";
import { FlowBuilder, BLANK_FLOW } from "./flow-builder";
import { FlowRunner } from "./flow-runner";
import { StepChain } from "./flow-library";
import { templateById } from "./presets";
import { readSavedWorkflows } from "./storage";
import type { Workflow } from "./model";

function useSaved(id: string) {
  const [state, setState] = useState<{ flow?: Workflow; error?: string; loaded: boolean }>({ loaded: false });
  useEffect(() => {
    queueMicrotask(() => {
      try { setState({ flow: readSavedWorkflows().find((item) => item.workflow.id === id)?.workflow, loaded: true }); }
      catch (reason) { setState({ error: reason instanceof Error ? reason.message : "Browser storage is unavailable.", loaded: true }); }
    });
  }, [id]);
  return state;
}

function Missing({ message }: { message: string }) {
  return <div className="mx-auto max-w-[720px] px-4 py-16 text-center"><h1 className="text-2xl font-semibold">Flow not found</h1><p className="mt-2 text-muted-foreground">{message}</p><Link href="/flows" className="mt-6 inline-block underline">Back to Flows</Link></div>;
}

/** /flows/new: blank, or pre-filled from ?template=<preset id> (templates and "Customize" from a ready-made Flow). */
export function NewFlowPage() {
  const template = useSearchParams().get("template");
  const start = (template && templateById(template)) || BLANK_FLOW;
  return <FlowBuilder key={start.id} initial={start.id === BLANK_FLOW.id ? start : { ...start, id: crypto.randomUUID() }} />;
}

export function EditFlowPage({ id }: { id: string }) {
  const { flow, error, loaded } = useSaved(id);
  if (!loaded) return <div className="mx-auto max-w-[720px] px-4 py-16 text-center text-muted-foreground" role="status">Loading your Flow...</div>;
  if (!flow) return <Missing message={error ?? "This Flow is not saved in this browser."} />;
  return <FlowBuilder initial={flow} savedId={flow.id} />;
}

export function MyFlowPage({ id }: { id: string }) {
  const { flow, error, loaded } = useSaved(id);
  if (!loaded) return <div className="mx-auto max-w-[720px] px-4 py-16 text-center text-muted-foreground" role="status">Loading your Flow...</div>;
  if (!flow) return <Missing message={error ?? "This Flow is not saved in this browser."} />;
  return <div className="mx-auto max-w-[1000px] px-4 py-8 md:px-6">
    <Link href="/flows" className="text-sm text-muted-foreground hover:text-foreground">Flows / My Flows</Link>
    <h1 className="mt-3 text-[32px] leading-tight font-bold md:text-[40px]">{flow.name}</h1>
    {flow.description && <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{flow.description}</p>}
    <div className="mt-5 flex flex-wrap items-center gap-4"><StepChain flow={flow} /><Link href={`/flows/edit/${flow.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-muted"><Pencil className="size-3.5" />Edit</Link></div>
    <div className="mt-8"><FlowRunner workflow={flow} /></div>
  </div>;
}
