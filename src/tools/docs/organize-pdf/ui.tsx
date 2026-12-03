"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, FilePlus2, RotateCw, Trash2, Undo2 } from "lucide-react";
import { FileTool, type FileResult } from "@/components/templates/file-tool";
import { loadPdfJs, SAFE_PDF_OPTIONS } from "@/lib/documents/pdfjs";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { organizePDF, type PageSpec } from "./engine";

interface Item {
  uid: string;
  source: number | null;
  rotate: number;
  deleted: boolean;
}

const uid = () => Math.random().toString(36).slice(2, 10);

/** Renders small thumbnails of every page, one at a time so big files don't freeze the tab. */
async function renderThumbs(file: File, onThumb: (index: number, url: string) => void, cancelled: () => boolean): Promise<number> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), ...SAFE_PDF_OPTIONS });
  try {
    const doc = await task.promise;
    for (let i = 1; i <= doc.numPages; i++) {
      if (cancelled()) break;
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 140 / base.width });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport }).promise;
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.7));
      if (blob) onThumb(i - 1, URL.createObjectURL(blob));
      page.cleanup();
      canvas.width = canvas.height = 0;
    }
    return doc.numPages;
  } finally {
    await task.destroy();
  }
}

async function sample(): Promise<File> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const colors = [rgb(0.99, 0.95, 0.78), rgb(0.88, 0.95, 0.99), rgb(0.86, 0.99, 0.91), rgb(0.99, 0.9, 0.9)];
  for (let n = 1; n <= 4; n++) {
    const page = doc.addPage([612, 792]);
    page.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: colors[n - 1] });
    page.drawText(`Page ${n}`, { x: 200, y: 380, size: 48, font, color: rgb(0.2, 0.2, 0.25) });
  }
  return new File([(await doc.save()) as BlobPart], "sample-pages.pdf", { type: "application/pdf" });
}

export function OrganizePdfEngine() {
  const [file, setFile] = useState<File | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const dragFrom = useRef<number | null>(null);

  // Thumbnails are rendered once per file; pages are identified by their position in the original.
  useEffect(() => {
    if (!file) return;
    let stop = false;
    const urls: string[] = [];
    void renderThumbs(
      file,
      (i, url) => {
        urls.push(url);
        if (!stop) setThumbs((t) => ({ ...t, [i]: url }));
      },
      () => stop,
    ).catch(() => undefined);
    return () => {
      stop = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [file]);

  const kept = items.filter((i) => !i.deleted);
  const patch = (id: string, change: Partial<Item>) => setItems((prev) => prev.map((i) => (i.uid === id ? { ...i, ...change } : i)));
  const moveTo = (from: number, to: number) =>
    setItems((prev) => {
      if (to < 0 || to >= prev.length || from === to) return prev;
      const next = [...prev];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it);
      return next;
    });
  const insertBlank = (after: number) =>
    setItems((prev) => {
      const next = [...prev];
      next.splice(after + 1, 0, { uid: uid(), source: null, rotate: 0, deleted: false });
      return next;
    });

  const run = async (files: File[], progress: (m: string) => void): Promise<FileResult[]> => {
    const f = files[0];
    if (!kept.length) throw new Error("Keep at least one page.");
    progress("Building your PDF…");
    const spec: PageSpec[] = kept.map((i) => ({ source: i.source, rotate: i.rotate }));
    const bytes = await organizePDF(await f.arrayBuffer(), spec);
    return [{ name: f.name.replace(/\.pdf$/i, "") + "-organized.pdf", blob: new Blob([bytes as BlobPart], { type: "application/pdf" }) }];
  };

  return (
    <FileTool
      noun={{ one: "PDF", many: "PDFs" }}
      accept="application/pdf,.pdf"
      sample={sample}
      thumbnail={async (f) => {
        setThumbs({});
        setFile(f);
        return undefined;
      }}
      describe={async (f) => {
        const { PDFDocument } = await import("pdf-lib");
        const n = (await PDFDocument.load(await f.arrayBuffer())).getPageCount();
        setItems(Array.from({ length: n }, (_, i) => ({ uid: uid(), source: i, rotate: 0, deleted: false })));
        return `${n} ${n === 1 ? "page" : "pages"}`;
      }}
      actionLabel={() => `Save ${kept.length} ${kept.length === 1 ? "page" : "pages"} as PDF`}
      run={run}
      settings={
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Pages</legend>
          <p className="mb-3 text-[13px] text-muted-foreground">Drag a page to move it, or use the arrows.</p>
          <ol className="grid grid-cols-2 gap-2">
            {items.map((it, i) => {
              const position = items.slice(0, i + 1).filter((x) => !x.deleted).length;
              return (
                <li
                  key={it.uid}
                  draggable
                  onDragStart={() => (dragFrom.current = i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragFrom.current !== null) moveTo(dragFrom.current, i);
                    dragFrom.current = null;
                  }}
                  className={cn("rounded-lg border bg-card p-1.5", it.deleted && "opacity-40")}
                >
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-muted">
                    {it.source === null ? (
                      <span className="text-xs text-muted-foreground">Blank page</span>
                    ) : thumbs[it.source] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- local preview
                      <img
                        src={thumbs[it.source]}
                        alt={`Page ${it.source + 1}`}
                        className="max-h-full max-w-full object-contain transition-transform duration-200"
                        style={{ transform: `rotate(${it.rotate}deg)` }}
                        draggable={false}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">Loading…</span>
                    )}
                  </div>
                  <p className="mt-1 text-center text-[12px] text-muted-foreground tabular">{it.deleted ? "Removed" : `New page ${position}`}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Move earlier" disabled={i === 0} onClick={() => moveTo(i, i - 1)}>
                      <ArrowLeft className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Rotate 90 degrees" onClick={() => patch(it.uid, { rotate: (it.rotate + 90) % 360 })} disabled={it.deleted}>
                      <RotateCw className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Add a blank page after" onClick={() => insertBlank(i)}>
                      <FilePlus2 className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label={it.deleted ? "Restore page" : "Delete page"}
                      onClick={() => (it.source === null ? setItems((p) => p.filter((x) => x.uid !== it.uid)) : patch(it.uid, { deleted: !it.deleted }))}
                    >
                      {it.deleted ? <Undo2 className="size-3.5" /> : <Trash2 className="size-3.5" />}
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Move later" disabled={i === items.length - 1} onClick={() => moveTo(i, i + 1)}>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        </fieldset>
      }
    />
  );
}
