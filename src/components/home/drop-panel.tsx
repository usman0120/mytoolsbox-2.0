"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FileImage, FileText, FileVideo, Upload } from "lucide-react";
import { acceptsFile, portTypeOf, type CatalogEntry } from "@/runtime/ports";
import { addToTray } from "@/runtime/file-store";
import { cn } from "@/lib/utils";

/** Hero "Drop anything" panel: stores the file in the Tray (in this browser only) and lists matching tools. */
export function DropPanel({ catalog }: { catalog: CatalogEntry[] }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [state, setState] = useState<{ name: string; id: string; tools: CatalogEntry[] } | null>(null);
  const [error, setError] = useState("");

  async function handle(file: File | undefined) {
    if (!file) return;
    setError("");
    const type = portTypeOf(file.type, file.name);
    const tools = catalog.filter((t) => acceptsFile(t, type)).slice(0, 6);
    const item = await addToTray(file, { origin: "upload", kind: "input" });
    if (!item) {
      setError("That file could not be kept on this device. Try a smaller file.");
      return;
    }
    setState({ name: file.name, id: item.id, tools });
  }

  return (
    <section aria-labelledby="drop-title" className="rounded-xl border bg-card p-5">
      <h2 id="drop-title" className="text-lg font-semibold">
        Drop anything
      </h2>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void handle(e.dataTransfer.files[0]);
        }}
        className={cn("mt-3 flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-5 text-center transition-colors", over && "border-foreground/40 bg-muted")}
      >
        {state ? (
          <div className="w-full text-left" aria-live="polite">
            <p className="truncate text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{state.name}</span> is ready. What do you want to do?
            </p>
            {state.tools.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {state.tools.map((t) => (
                  <li key={t.id}>
                    <Link href={`${t.url}?tray=${state.id}`} className="inline-flex h-9 items-center rounded-full border bg-background px-3 text-sm hover:border-foreground/30">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No tool takes this file type yet.</p>
            )}
            <button type="button" onClick={() => inputRef.current?.click()} className="mt-3 text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
              Choose another file
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2 text-muted-foreground" aria-hidden="true">
              <span className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs"><FileText className="size-3.5" /> PDF</span>
              <span className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs"><FileImage className="size-3.5" /> JPG</span>
              <span className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs"><FileVideo className="size-3.5" /> MP4</span>
            </div>
            <p className="text-sm text-muted-foreground">Drop a file to see what you can do</p>
            <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
              <Upload className="size-4" /> Choose a file
            </button>
          </>
        )}
      </div>
      <input ref={inputRef} type="file" className="sr-only" tabIndex={-1} aria-label="Choose a file" onChange={(e) => void handle(e.target.files?.[0])} />
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Stays on your device. Nothing is uploaded.</p>
    </section>
  );
}
