"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { Clock, Copy, Download, Star, Trash2, Upload, Workflow } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAiQuota } from "@/lib/ai/use-ai-quota";
import { SpaceGlyph } from "@/components/shell/space-glyph";
import { readSavedWorkflows, removeSavedWorkflow, saveWorkflow, type SavedWorkflow } from "@/flows/storage";
import type { Workflow as WorkflowDef } from "@/flows/model";
import {
  BACKUP_REMINDER_AT,
  clearAllHistory,
  clearEverything,
  deleteItem,
  exportBackup,
  importData,
  lastBackupAt,
  listHistory,
  listItems,
  readBackupFile,
  useWorkspace,
  type HistoryEntry,
  type Prefs,
  type SavedItem,
} from "@/lib/workspace/store";
import type { ToolIndexEntry } from "@/tools/catalog";
import type { SpaceId } from "@/spaces";
import { cn } from "@/lib/utils";

type Space = { id: SpaceId; name: string; color: string };
const TABS = [
  { id: "favorites", label: "Favorites" },
  { id: "history", label: "History" },
  { id: "flows", label: "Flows" },
  { id: "saved", label: "Saved" },
  { id: "settings", label: "Settings" },
  { id: "backup", label: "Backup" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const when = (t: number) => {
  const d = (Date.now() - t) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)} min ago`;
  if (d < 86400) return `${Math.floor(d / 3600)} h ago`;
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: d > 300 * 86400 ? "numeric" : undefined });
};

function ToolRow({ tool, space, meta, action }: { tool: ToolIndexEntry; space?: Space; meta?: string; action?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ color: space?.color, background: `color-mix(in srgb, ${space?.color ?? "var(--muted)"} 14%, transparent)` }}>
        {space && <SpaceGlyph space={space.id} className="size-4" />}
      </span>
      <Link href={tool.url} className="min-w-0 flex-1">
        <span className="block truncate font-medium hover:underline">{tool.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{meta ?? tool.tagline}</span>
      </Link>
      {action}
    </li>
  );
}

function Empty({ title, body, cta }: { title: string; body: string; cta?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      {cta && <div className="mt-4">{cta}</div>}
    </div>
  );
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function WorkspaceClient({ tools, spaces }: { tools: ToolIndexEntry[]; spaces: Space[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: TabId = (TABS.find((t) => t.id === params.get("tab"))?.id ?? "favorites") as TabId;
  const { ready, error, favorites, prefs, toggleFavorite, setPrefs } = useWorkspace();
  const { quota } = useAiQuota();
  const { setTheme } = useTheme();

  const byId = useMemo(() => new Map(tools.map((t) => [t.id, t])), [tools]);
  const spaceOf = useCallback((t: ToolIndexEntry) => spaces.find((s) => s.id === t.space), [spaces]);

  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [items, setItems] = useState<SavedItem[] | null>(null);
  const [flows, setFlows] = useState<SavedWorkflow[]>([]);
  const [backupAt, setBackupAt] = useState<number | undefined>();
  // Backup older than 30 days (or none); computed when loaded, not during render.
  const [backupStale, setBackupStale] = useState(false);
  const [listError, setListError] = useState("");
  const [openItem, setOpenItem] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const restoreInput = useRef<HTMLInputElement>(null);

  const reload = useCallback(() => {
    listHistory(300).then(setHistory).catch((e: Error) => setListError(e.message));
    listItems().then(setItems).catch((e: Error) => setListError(e.message));
    lastBackupAt().then((t) => {
      setBackupAt(t);
      setBackupStale(!t || Date.now() - t > 30 * 86400_000);
    });
    try {
      setFlows(readSavedWorkflows());
    } catch {
      setFlows([]);
    }
  }, []);

  useEffect(() => {
    if (ready) queueMicrotask(reload);
  }, [ready, reload]);

  const go = (id: TabId) => router.replace(`${pathname}${id === "favorites" ? "" : `?tab=${id}`}`, { scroll: false });

  const backup = async () => {
    try {
      download(await exportBackup(flows), `mytoolsbox-backup-${new Date().toISOString().slice(0, 10)}.mytoolsbox.json`);
      setBackupAt(Date.now());
      setBackupStale(false);
      toast.success("Backup downloaded. Restore it in any browser from this page.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Backup failed. Try again.");
    }
  };

  const restore = async (file: File) => {
    try {
      const data = await readBackupFile(file);
      const r = await importData(data);
      let addedFlows = 0;
      for (const f of (data.flows ?? []) as SavedWorkflow[]) {
        try {
          if (f?.workflow) {
            saveWorkflow(f.workflow as WorkflowDef);
            addedFlows++;
          }
        } catch {
          // Skip a Flow that doesn't validate; the rest still restore.
        }
      }
      reload();
      toast.success("Backup restored", { description: `${r.favorites} favorites, ${r.history} history entries, ${r.items} saved items and ${addedFlows} Flows added.` });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't restore that file.");
    }
  };

  const updatePrefs = async (patch: Partial<Prefs>) => {
    try {
      await setPrefs(patch);
      if (patch.theme) setTheme(patch.theme);
    } catch {
      toast.error("Couldn't save your settings.");
    }
  };

  const favTools = favorites.map((id) => byId.get(id)).filter((t): t is ToolIndexEntry => !!t);
  const itemCount = items?.length ?? 0;
  const needsBackup = itemCount >= BACKUP_REMINDER_AT && backupStale;

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 md:px-6">
      <header>
        <h1 className="text-[28px] leading-tight font-bold md:text-[32px]">Your stuff</h1>
        <p className="mt-1 text-sm text-muted-foreground">Saved in this browser on this device. Export a backup to move it.</p>
      </header>

      {needsBackup && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
          <p className="text-sm">You have {itemCount} saved items. Back them up so clearing your browser doesn&apos;t lose them.</p>
          <Button size="sm" onClick={backup}>
            <Download className="size-4" /> Back up now
          </Button>
        </div>
      )}

      <nav aria-label="Your stuff sections" className="mt-6 flex gap-1 overflow-x-auto border-b [scrollbar-width:none]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => go(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              tab === t.id ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {(error || listError) && <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error || listError}</p>}

      <div className="mt-6">
        {tab === "favorites" &&
          (favTools.length ? (
            <ul className="divide-y rounded-xl border bg-card">
              {favTools.map((t) => (
                <ToolRow
                  key={t.id}
                  tool={t}
                  space={spaceOf(t)}
                  action={
                    <Button variant="ghost" size="icon" aria-label={`Remove ${t.name} from favorites`} onClick={() => toggleFavorite(t.id).catch(() => toast.error("Couldn't update favorites."))}>
                      <Star className="size-[18px] fill-current text-[var(--color-space-calc)]" />
                    </Button>
                  }
                />
              ))}
            </ul>
          ) : (
            <Empty title="No favorites yet" body="Tap the star on any tool to keep it here." cta={<Link href="/" className="text-sm font-medium underline underline-offset-4">Find a tool</Link>} />
          ))}

        {tab === "history" && (
          <div>
            {history === null ? (
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
            ) : history.length ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Tools you opened. File contents are never recorded.</p>
                  <Button variant="ghost" size="sm" onClick={() => clearAllHistory().then(() => setHistory([]))}>
                    <Trash2 className="size-4" /> Clear
                  </Button>
                </div>
                <ul className="divide-y rounded-xl border bg-card">
                  {history.flatMap((h) => {
                    const t = byId.get(h.toolId);
                    return t ? [<ToolRow key={h.id} tool={t} space={spaceOf(t)} meta={when(h.at)} action={<Clock className="size-4 text-muted-foreground" />} />] : [];
                  })}
                </ul>
              </>
            ) : (
              <Empty title="No history yet" body="Tools you open are listed here. File contents are never recorded." />
            )}
          </div>
        )}

        {tab === "flows" &&
          (flows.length ? (
            <ul className="divide-y rounded-xl border bg-card">
              {flows.map((f) => (
                <li key={f.workflow.id} className="flex items-center gap-3 px-4 py-3">
                  <Workflow className="size-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{f.workflow.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {f.workflow.steps.length} steps · edited {when(f.updatedAt)}
                    </p>
                  </div>
                  <Link href="/flows" className="text-sm font-medium underline-offset-4 hover:underline">
                    Open
                  </Link>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${f.workflow.name}`} onClick={() => setFlows(removeSavedWorkflow(f.workflow.id))}>
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No saved Flows" body="Build a Flow to chain tools together, then save it to reuse it here." cta={<Link href="/flows" className="text-sm font-medium underline underline-offset-4">Open Flows</Link>} />
          ))}

        {tab === "saved" &&
          (items === null ? (
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
          ) : items.length ? (
            <ul className="divide-y rounded-xl border bg-card">
              {items.map((it) => {
                const t = byId.get(it.toolId);
                return (
                  <li key={it.id} className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpenItem(openItem === it.id ? null : it.id)} aria-expanded={openItem === it.id}>
                        <span className="block truncate font-medium">{it.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {t?.name ?? "Saved result"} · {when(it.updatedAt)}
                        </span>
                      </button>
                      {(it.kind === "design" || it.kind === "diagram") && t ? (
                        <Link href={`${t.url}?item=${encodeURIComponent(it.id)}`} className="rounded-md px-2.5 py-1.5 text-sm font-medium hover:bg-muted">
                          Open
                        </Link>
                      ) : (
                        <Button variant="ghost" size="icon" aria-label="Copy" onClick={() => navigator.clipboard.writeText(it.content).then(() => toast.success("Copied"))}>
                          <Copy className="size-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" aria-label={`Delete ${it.title}`} onClick={() => deleteItem(it.id).then(() => setItems((prev) => prev?.filter((x) => x.id !== it.id) ?? null))}>
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    {openItem === it.id && it.kind !== "design" && it.kind !== "diagram" && <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs whitespace-pre-wrap">{it.content}</pre>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title="Nothing saved yet" body="Results you save from AI apps, calculators and editors appear here." />
          ))}

        {tab === "settings" && (
          <div className="space-y-6">
            <section className="divide-y rounded-xl border bg-card">
              <h2 className="px-4 py-3 font-sans text-sm font-semibold">Preferences</h2>
              {(
                [
                  { key: "theme", label: "Theme", options: [["system", "Match device"], ["light", "Light"], ["dark", "Dark"]] },
                  { key: "units", label: "Units", options: [["metric", "Metric"], ["imperial", "Imperial"]] },
                  { key: "aiTone", label: "AI answers", options: [["simple", "Simple"], ["standard", "Standard"], ["detailed", "Detailed"]] },
                  { key: "defaultSpace", label: "Start page", options: [["", "Home"], ...spaces.map((s) => [s.id, s.name])] },
                ] as { key: keyof Prefs; label: string; options: string[][] }[]
              ).map((row) => (
                <label key={row.key} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <span>{row.label}</span>
                  <select value={prefs[row.key]} onChange={(e) => updatePrefs({ [row.key]: e.target.value } as Partial<Prefs>)} className="h-9 rounded-md border bg-background px-2 text-sm">
                    {row.options.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </section>
            <section className="rounded-xl border bg-card p-4">
              <h2 className="font-sans text-sm font-semibold">AI allowance</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {quota ? `${quota.remaining} of ${quota.limit} AI requests left today on this device.` : "Checking today's AI allowance…"} It resets at midnight UTC. Every other tool is unlimited.
              </p>
            </section>
          </div>
        )}

        {tab === "backup" && (
          <div className="space-y-6">
            <section className="rounded-xl border bg-card p-4">
              <h2 className="font-sans text-sm font-semibold">Back up</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Download your favorites, history, saved items, Flows and settings as one file. Files in the Tray aren&apos;t included.
                {backupAt ? ` Last backup: ${when(backupAt)}.` : ""}
              </p>
              <Button className="mt-3" onClick={backup}>
                <Download className="size-4" /> Download backup
              </Button>
            </section>
            <section className="rounded-xl border bg-card p-4">
              <h2 className="font-sans text-sm font-semibold">Restore</h2>
              <p className="mt-1 text-sm text-muted-foreground">Open a .mytoolsbox.json backup to add it to this browser. Nothing here is removed; newer copies of saved items win.</p>
              <input ref={restoreInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} onChange={(e) => (e.target.files?.[0] && restore(e.target.files[0]), (e.target.value = ""))} />
              <Button variant="outline" className="mt-3" onClick={() => restoreInput.current?.click()}>
                <Upload className="size-4" /> Restore from file
              </Button>
            </section>
            <section className="rounded-xl border border-destructive/30 p-4">
              <h2 className="font-sans text-sm font-semibold text-destructive">Clear everything</h2>
              <p className="mt-1 text-sm text-muted-foreground">Removes favorites, history, saved items and settings from this browser. This can&apos;t be undone unless you have a backup.</p>
              {confirmClear ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="destructive"
                    onClick={() =>
                      clearEverything()
                        .then(() => {
                          setConfirmClear(false);
                          reload();
                          toast.success("Cleared from this browser.");
                        })
                        .catch(() => toast.error("Couldn't clear. Try again."))
                    }
                  >
                    Yes, clear everything
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="mt-3" onClick={() => setConfirmClear(true)}>
                  <Trash2 className="size-4" /> Clear everything
                </Button>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
