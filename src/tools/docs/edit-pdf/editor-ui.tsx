"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  Circle,
  Download,
  Eraser,
  Highlighter,
  ImagePlus,
  Loader2,
  Minus,
  PenLine,
  Square,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadPdfJs, SAFE_PDF_OPTIONS } from "@/lib/documents/pdfjs";
import { cn } from "@/lib/utils";
import { applyEdits, normalizeBox, type PdfEdit } from "./engine";

type Tool = "highlight" | "text" | "rect" | "ellipse" | "line" | "image" | "sign" | "erase";

interface RenderedPage {
  url: string;
  /** Displayed size in PDF points (rotation applied). */
  ptWidth: number;
  ptHeight: number;
}

interface PendingImage {
  data: Uint8Array;
  mime: "image/png" | "image/jpeg";
  /** width / height of the image in pixels. */
  aspect: number;
}

interface Drag {
  page: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const TOOLS: { id: Tool; label: string; icon: typeof Highlighter }[] = [
  { id: "highlight", label: "Highlight", icon: Highlighter },
  { id: "text", label: "Text", icon: Type },
  { id: "rect", label: "Rectangle", icon: Square },
  { id: "ellipse", label: "Ellipse", icon: Circle },
  { id: "line", label: "Line", icon: Minus },
  { id: "image", label: "Image", icon: ImagePlus },
  { id: "sign", label: "Sign", icon: PenLine },
  { id: "erase", label: "Erase", icon: Eraser },
];

const COLORS = ["#ffeb3b", "#111111", "#e53935", "#1e88e5", "#43a047", "#8e24aa"];
const MAX_BYTES = 100 * 1024 * 1024;
const MAX_PAGES = 300;

let nextId = 0;
const newId = () => `e${Date.now().toString(36)}${(nextId++).toString(36)}`;

async function readImage(file: File): Promise<PendingImage> {
  const mime = file.type === "image/png" ? "image/png" : file.type === "image/jpeg" ? "image/jpeg" : null;
  if (!mime) throw new Error("Use a PNG or JPEG image.");
  const bitmap = await createImageBitmap(file);
  const aspect = bitmap.width / bitmap.height;
  bitmap.close();
  return { data: new Uint8Array(await file.arrayBuffer()), mime, aspect };
}

/** Signature pad: draw with mouse, pen or finger, then place it on a page. */
function SignaturePad({ onDone }: { onDone: (img: PendingImage) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height] as const;
  };
  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0b1f66";
    ctx.beginPath();
    ctx.moveTo(...point(e));
  };
  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvas.current!.getContext("2d")!;
    ctx.lineTo(...point(e));
    ctx.stroke();
    setEmpty(false);
  };
  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setEmpty(true);
  };
  const use = () => {
    canvas.current!.toBlob(async (blob) => {
      if (!blob) return;
      onDone({ data: new Uint8Array(await blob.arrayBuffer()), mime: "image/png", aspect: canvas.current!.width / canvas.current!.height });
    }, "image/png");
  };

  return (
    <div className="space-y-2 rounded-lg border bg-card p-3">
      <p className="text-sm font-medium">Draw your signature</p>
      <canvas
        ref={canvas}
        width={600}
        height={200}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => (drawing.current = false)}
        onPointerCancel={() => (drawing.current = false)}
        aria-label="Signature pad"
        className="aspect-[3/1] w-full max-w-md cursor-crosshair touch-none rounded-md border bg-white"
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={use} disabled={empty}>
          Use signature
        </Button>
        <Button size="sm" variant="ghost" onClick={clear} disabled={empty}>
          Clear
        </Button>
      </div>
    </div>
  );
}

function EditOverlay({ edit, page, erasing, onErase }: { edit: PdfEdit; page: RenderedPage; erasing: boolean; onErase: () => void }) {
  const common = {
    onClick: erasing ? onErase : undefined,
    role: erasing ? "button" : undefined,
    "aria-label": erasing ? `Remove ${edit.kind}` : undefined,
    className: cn("absolute", erasing ? "cursor-pointer outline-dashed outline-1 outline-destructive" : "pointer-events-none"),
  };
  // Stroke widths are in points; the page is drawn at its width, so scale by the rendered width via cqw.
  const stroke = (w: number) => `calc(${w / page.ptWidth} * 100cqw)`;
  const pct = (v: number) => `${v * 100}%`;

  switch (edit.kind) {
    case "highlight":
      return <div {...common} style={{ left: pct(edit.x), top: pct(edit.y), width: pct(edit.w), height: pct(edit.h), background: edit.color, opacity: 0.35 }} />;
    case "rect":
    case "ellipse":
      return (
        <div
          {...common}
          style={{
            left: pct(edit.x),
            top: pct(edit.y),
            width: pct(edit.w),
            height: pct(edit.h),
            border: `${stroke(edit.strokeWidth)} solid ${edit.color}`,
            borderRadius: edit.kind === "ellipse" ? "50%" : 0,
          }}
        />
      );
    case "text":
      return (
        <div
          {...common}
          style={{ left: pct(edit.x), top: pct(edit.y), fontSize: `calc(${edit.size} * 100cqh)`, lineHeight: 1.2, color: edit.color, fontFamily: "Helvetica, Arial, sans-serif", whiteSpace: "pre" }}
        >
          {edit.text}
        </div>
      );
    case "image":
      return <ImageOverlay edit={edit} common={common} pct={pct} />;
    case "line":
      return (
        <svg {...common} viewBox="0 0 1 1" preserveAspectRatio="none" style={{ left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <line
            x1={edit.x1}
            y1={edit.y1}
            x2={edit.x2}
            y2={edit.y2}
            stroke={edit.color}
            vectorEffect="non-scaling-stroke"
            // Wider invisible hit area while erasing; the visible width follows the PDF thickness.
            style={{ strokeWidth: `max(1.5px, ${stroke(edit.strokeWidth)})`, pointerEvents: erasing ? "stroke" : "none" }}
          />
        </svg>
      );
  }
}

function ImageOverlay({
  edit,
  common,
  pct,
}: {
  edit: Extract<PdfEdit, { kind: "image" }>;
  common: Record<string, unknown>;
  pct: (v: number) => string;
}) {
  const url = useMemo(() => URL.createObjectURL(new Blob([edit.data as BlobPart], { type: edit.mime })), [edit.data, edit.mime]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
  return <img {...common} src={url} alt="" style={{ left: pct(edit.x), top: pct(edit.y), width: pct(edit.w), height: pct(edit.h) }} />;
}

/** Edit PDF: highlight, add text, shapes, images and a signature on the pages themselves, then download. */
export function PdfEditorEngine() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [edits, setEdits] = useState<PdfEdit[]>([]);
  const [tool, setTool] = useState<Tool>("highlight");
  const [color, setColor] = useState(COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [fontSize, setFontSize] = useState(14);
  const [text, setText] = useState("");
  const [pending, setPending] = useState<PendingImage | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  const revoke = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
  };
  useEffect(() => revoke, []);

  const open = useCallback(async (f: File) => {
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) return toast.error("Choose a PDF file.");
    if (f.size > MAX_BYTES) return toast.error("This PDF is over 100 MB. Try a smaller file.");
    revoke();
    setPages([]);
    setEdits([]);
    setFile(f);
    setLoading("Opening…");
    try {
      const data = new Uint8Array(await f.arrayBuffer());
      const pdfjs = await loadPdfJs();
      const task = pdfjs.getDocument({ data: data.slice(), ...SAFE_PDF_OPTIONS });
      const doc = await task.promise;
      if (doc.numPages > MAX_PAGES) throw new Error(`This PDF has ${doc.numPages} pages. Edit PDF handles up to ${MAX_PAGES}; split it first.`);
      const out: RenderedPage[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        setLoading(`Rendering page ${i} of ${doc.numPages}…`);
        const page = await doc.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(2, 1400 / base.width) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
        const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL("image/jpeg", 0.9);
        if (blob) urls.current.push(url);
        out.push({ url, ptWidth: base.width, ptHeight: base.height });
        page.cleanup();
      }
      await task.destroy();
      setBytes(data);
      setPages(out);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      toast.error(/password/i.test(msg) ? "This PDF is password-protected. Unlock it first, then edit it." : msg || "Couldn't open this PDF.");
      setFile(null);
      setBytes(null);
    } finally {
      setLoading(null);
    }
  }, []);

  const add = (edit: PdfEdit) => setEdits((list) => [...list, edit]);
  const undo = useCallback(() => setEdits((list) => list.slice(0, -1)), []);

  useEffect(() => {
    if (!pages.length) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !/INPUT|TEXTAREA/.test(target.tagName)) {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pages.length, undo]);

  const at = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  const onDown = (index: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const p = at(e);
    const page = pages[index];
    if (tool === "highlight" || tool === "rect" || tool === "ellipse" || tool === "line") {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrag({ page: index, x0: p.x, y0: p.y, x1: p.x, y1: p.y });
    } else if (tool === "text") {
      if (!text.trim()) return toast.info("Type the text to add first, then click the page.");
      add({ id: newId(), page: index, kind: "text", x: p.x, y: p.y, text, size: fontSize / page.ptHeight, color });
    } else if ((tool === "image" || tool === "sign") && pending) {
      const w = tool === "sign" ? 0.28 : 0.35;
      const h = (w * page.ptWidth) / pending.aspect / page.ptHeight;
      const box = normalizeBox({ x: p.x - w / 2, y: p.y - h / 2, w, h });
      add({ id: newId(), page: index, kind: "image", ...box, data: pending.data, mime: pending.mime });
    } else if (tool === "image") {
      imageInput.current?.click();
    }
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const p = at(e);
    setDrag({ ...drag, x1: p.x, y1: p.y });
  };

  const onUp = () => {
    if (!drag) return;
    const { page, x0, y0, x1, y1 } = drag;
    setDrag(null);
    if (Math.hypot(x1 - x0, y1 - y0) < 0.01) return;
    if (tool === "line") return add({ id: newId(), page, kind: "line", x1: x0, y1: y0, x2: x1, y2: y1, color, strokeWidth });
    const box = normalizeBox({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    if (tool === "highlight") add({ id: newId(), page, kind: "highlight", ...box, color });
    else if (tool === "rect" || tool === "ellipse") add({ id: newId(), page, kind: tool, ...box, color, strokeWidth });
  };

  const save = async () => {
    if (!bytes || !file) return;
    setSaving(true);
    try {
      const out = await applyEdits(bytes, edits);
      const url = URL.createObjectURL(new Blob([out as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name.replace(/\.pdf$/i, "") + "-edited.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success("Edited PDF downloaded");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      toast.error(/encrypt/i.test(msg) ? "This PDF is encrypted. Unlock it first, then edit it." : msg || "Couldn't save the PDF.");
    } finally {
      setSaving(false);
    }
  };

  const pickImage = async (f: File | undefined) => {
    if (!f) return;
    try {
      setPending(await readImage(f));
      setTool("image");
      toast.info("Click a page to place the image.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't read that image.");
    }
  };

  if (!pages.length) {
    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files[0];
          if (f) void open(f);
        }}
        className={cn("flex min-h-64 flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center", dragOver && "border-primary bg-primary/5")}
      >
        <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => e.target.files?.[0] && open(e.target.files[0])} />
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin" />
            {loading}
          </p>
        ) : (
          <>
            <Button size="lg" onClick={() => fileInput.current?.click()} className="gap-2">
              <Upload className="size-4" /> Choose a PDF
            </Button>
            <p className="mt-3 text-sm text-muted-foreground">or drop a PDF here</p>
          </>
        )}
      </div>
    );
  }

  const dragBox = drag && tool !== "line" ? normalizeBox({ x: drag.x0, y: drag.y0, w: drag.x1 - drag.x0, h: drag.y1 - drag.y0 }, 0) : null;

  return (
    <div className="space-y-4">
      <div className="sticky top-14 z-10 space-y-3 rounded-xl border bg-background/95 p-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Edit tools">
          {TOOLS.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              size="sm"
              variant={tool === id ? "default" : "ghost"}
              aria-pressed={tool === id}
              onClick={() => {
                setTool(id);
                // Highlights default to yellow; shapes and text shouldn't inherit it.
                if (id === "highlight") setColor(COLORS[0]);
                else if (color === COLORS[0]) setColor(COLORS[2]);
                if (id === "image" && !pending) imageInput.current?.click();
                if (id === "sign") setPending(null);
              }}
              className="gap-1.5"
            >
              <Icon className="size-4" /> {label}
            </Button>
          ))}
          <span className="mx-1 h-6 w-px bg-border" aria-hidden />
          <Button size="sm" variant="ghost" onClick={undo} disabled={!edits.length} className="gap-1.5" aria-label="Undo (Ctrl+Z)">
            <Undo2 className="size-4" /> Undo
          </Button>
          <Button size="sm" onClick={save} disabled={saving} className="ml-auto gap-1.5">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Download PDF
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          {tool !== "image" && tool !== "sign" && tool !== "erase" && (
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Color">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={`Color ${c}`}
                  onClick={() => setColor(c)}
                  className={cn("size-7 rounded-full border-2", color === c ? "border-foreground" : "border-transparent")}
                  style={{ background: c }}
                />
              ))}
            </div>
          )}
          {(tool === "rect" || tool === "ellipse" || tool === "line") && (
            <label className="flex items-center gap-2">
              Thickness
              <input type="range" min={1} max={8} value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} />
            </label>
          )}
          {tool === "text" && (
            <>
              <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Text to add, then click the page" className="h-9 w-full max-w-xs" aria-label="Text to add" />
              <label className="flex items-center gap-2">
                Size
                <input type="range" min={8} max={48} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
                <span className="tabular w-8">{fontSize}</span>
              </label>
            </>
          )}
          {tool === "image" && (
            <span className="text-muted-foreground">
              {pending ? "Click a page to place the image. " : ""}
              <button type="button" className="underline underline-offset-4" onClick={() => imageInput.current?.click()}>
                {pending ? "Choose another image" : "Choose an image"}
              </button>
            </span>
          )}
          {tool === "sign" && pending && <span className="text-muted-foreground">Click a page to place your signature.</span>}
          {tool === "erase" && <span className="text-muted-foreground">Click an edit to remove it.</span>}
          {tool === "highlight" && <span className="text-muted-foreground">Drag over the text to highlight.</span>}
          <span className="ml-auto text-[13px] text-muted-foreground">
            {file?.name} · {pages.length} {pages.length === 1 ? "page" : "pages"} · {edits.length} {edits.length === 1 ? "edit" : "edits"}
          </span>
        </div>
        {tool === "sign" && !pending && <SignaturePad onDone={setPending} />}
        <input ref={imageInput} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => void pickImage(e.target.files?.[0])} />
      </div>

      <div className="mx-auto max-w-4xl space-y-6">
        {pages.map((page, index) => (
          <figure key={page.url} className="space-y-1">
            <div
              className={cn("relative select-none overflow-hidden rounded-md border bg-white shadow-sm [container-type:size]", tool !== "erase" && "touch-none cursor-crosshair")}
              style={{ aspectRatio: `${page.ptWidth} / ${page.ptHeight}` }}
              onPointerDown={onDown(index)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => setDrag(null)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- rendered page bitmap */}
              <img src={page.url} alt={`Page ${index + 1}`} className="pointer-events-none absolute inset-0 size-full" draggable={false} />
              {edits
                .filter((e) => e.page === index)
                .map((e) => (
                  <EditOverlay key={e.id} edit={e} page={page} erasing={tool === "erase"} onErase={() => setEdits((list) => list.filter((x) => x.id !== e.id))} />
                ))}
              {drag?.page === index && dragBox && (
                <div
                  className="pointer-events-none absolute border border-dashed border-foreground/60"
                  style={{
                    left: `${dragBox.x * 100}%`,
                    top: `${dragBox.y * 100}%`,
                    width: `${dragBox.w * 100}%`,
                    height: `${dragBox.h * 100}%`,
                    background: tool === "highlight" ? `${color}59` : undefined,
                    borderRadius: tool === "ellipse" ? "50%" : undefined,
                  }}
                />
              )}
              {drag?.page === index && tool === "line" && (
                <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
                  <line x1={drag.x0} y1={drag.y0} x2={drag.x1} y2={drag.y1} stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
                </svg>
              )}
            </div>
            <figcaption className="text-center text-[13px] text-muted-foreground">Page {index + 1}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
